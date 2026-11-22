import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { after, before, test } from "node:test"
import { PGlite } from "@electric-sql/pglite"
import { camera, fixture, group, member, outsider } from "./camera-video-fixture.mjs"

let db
before(async () => {
  db = new PGlite()
  await db.exec(fixture)
  await db.exec(await readFile(new URL("../../supabase/migrations/20261122045201_camera_event_videos.sql", import.meta.url), "utf8"))
})
after(async () => { await db?.close() })

async function record(changes = {}) {
  const row = { id: randomUUID(), group_id: group, camera_id: camera, camera_name: "Camera",
    event_type: "fall", occurred_at: new Date().toISOString(), track_id: 1, confidence: .9,
    video_status: "pending", ...changes }
  await db.query("select public.record_camera_event($1::jsonb)", [JSON.stringify(row)])
  return row
}

async function asMember(userId, operation) {
  await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub = '${userId}'`)
  try { return await operation() } finally { await db.exec("RESET ROLE") }
}

async function ready(row) {
  return db.query("select public.finish_camera_event_video($1, 'ready', now() - interval '5 seconds', now() + interval '10 seconds') as saved", [row.id])
}

test("records pending videos for 30 days, preserves legacy events and deduplicates retries", async () => {
  const row = await record()
  await db.query("select public.record_camera_event($1::jsonb)", [JSON.stringify(row)])
  const { rows } = await db.query("select *, extract(epoch from video_expires_at - occurred_at) as retention from camera_detection_events where id = $1", [row.id])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].video_status, "pending")
  assert.equal(rows[0].video_path, `${group}/${row.id}.mp4`)
  assert.equal(Number(rows[0].retention), 30 * 86400)
  const legacy = await record({ video_status: undefined })
  const check = await db.query("select video_status, video_path from camera_detection_events where id = $1", [legacy.id])
  assert.deepEqual(check.rows[0], { video_status: "none", video_path: null })
})

test("ready transition is idempotent and cannot overwrite a ready video as failed", async () => {
  const row = await record()
  assert.equal((await ready(row)).rows[0].saved, true)
  assert.equal((await ready(row)).rows[0].saved, true)
  const failed = await db.query("select public.finish_camera_event_video($1, 'failed') as saved", [row.id])
  assert.equal(failed.rows[0].saved, false)
  await assert.rejects(db.query("update camera_detection_events set video_path = 'other-group/video.mp4' where id = $1", [row.id]), /camera_video_path_check/)
})

test("only active members can read ready unexpired files; public clients cannot write", async () => {
  const row = await record()
  await ready(row)
  const path = `${group}/${row.id}.mp4`
  await db.query("insert into storage.objects(bucket_id, name) values ('camera-event-videos', $1)", [path])
  const lookup = () => db.query("select name from storage.objects where name = $1", [path])
  assert.equal((await asMember(member, lookup)).rows.length, 1)
  assert.equal((await asMember(outsider, lookup)).rows.length, 0)
  await db.query("update care_group_members set status = 'inactive' where user_id = $1", [member])
  assert.equal((await asMember(member, lookup)).rows.length, 0)
  await db.query("update care_group_members set status = 'active' where user_id = $1", [member])
  await asMember(member, async () => {
    await assert.rejects(db.query("select public.finish_camera_event_video($1, 'failed')", [row.id]), /permission denied/)
    await assert.rejects(db.query("select * from public.camera_video_cleanup_candidates()"), /permission denied/)
    await assert.rejects(db.query("update camera_detection_events set video_status = 'failed' where id = $1", [row.id]), /permission denied/)
    await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values ('camera-event-videos','fake.mp4')"), /permission denied/)
  })
})

test("expired and pending files cannot be read; cleanup finds expired and orphaned objects", async () => {
  const old = await record({ occurred_at: "2000-01-01T00:00:00Z" })
  const pending = await record()
  const expiredPath = `${group}/${old.id}.mp4`
  const pendingPath = `${group}/${pending.id}.mp4`
  const orphan = `${randomUUID()}/${randomUUID()}.mp4`
  await db.query("insert into storage.objects(bucket_id,name,created_at) values ('camera-event-videos',$1,now()), ('camera-event-videos',$2,now()), ('camera-event-videos',$3,now()-interval '11 minutes')", [expiredPath, pendingPath, orphan])
  await asMember(member, async () => {
    assert.equal((await db.query("select name from storage.objects where name in ($1,$2)", [expiredPath, pendingPath])).rows.length, 0)
  })
  const candidates = await db.query("select * from public.camera_video_cleanup_candidates()")
  assert.ok(candidates.rows.some((row) => row.path === expiredPath && row.event_id === old.id))
  assert.ok(candidates.rows.some((row) => row.path === orphan && row.event_id === null))
  assert.ok(!candidates.rows.some((row) => row.path === pendingPath))
  assert.equal((await db.query("select count(*)::int as count from storage.objects where name=$1", [expiredPath])).rows[0].count, 1)
  assert.equal((await ready(old)).rows[0].saved, false)
})

test("deleted cameras preserve video history and deleted groups become cleanup candidates", async () => {
  const otherGroup = randomUUID(), otherCamera = randomUUID()
  await db.query("insert into care_groups values ($1)", [otherGroup])
  await db.query("insert into care_group_cameras values ($1,$2)", [otherCamera, otherGroup])
  const row = await record({ group_id: otherGroup, camera_id: otherCamera })
  await ready(row)
  const path = `${otherGroup}/${row.id}.mp4`
  await db.query("insert into storage.objects(bucket_id,name,created_at) values ('camera-event-videos',$1,now()-interval '11 minutes')", [path])
  await db.query("delete from care_group_cameras where id=$1", [otherCamera])
  assert.equal((await db.query("select camera_id,video_status from camera_detection_events where id=$1", [row.id])).rows[0].video_status, "ready")
  await db.query("delete from care_groups where id=$1", [otherGroup])
  assert.ok((await db.query("select * from camera_video_cleanup_candidates()")).rows.some((candidate) => candidate.path === path && candidate.event_id === null))
})
