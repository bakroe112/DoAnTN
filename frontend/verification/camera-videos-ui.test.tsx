import assert from "node:assert/strict"
import { afterEach, test } from "node:test"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { cameraVideoDuration, cameraVideoState } from "@/lib/cameras/event-video"
import type { CameraDetectionEvent } from "@/lib/types/camera"
import { CameraEventVideo } from "@/src/components/cameras/CameraEventVideo"

const originalFetch = globalThis.fetch
afterEach(() => { cleanup(); globalThis.fetch = originalFetch })

const base: CameraDetectionEvent = {
  id: "11111111-1111-4111-8111-111111111111", group_id: "group", camera_id: "camera", camera_name: "Phòng khách",
  occurred_at: "2026-11-22T10:00:00Z", event_type: "fall", track_id: 7, confidence: .9,
}

test("legacy, pending, failed and expired states are explicit", () => {
  for (const [state, label] of [[undefined, "Không có video"], ["pending", "Đang lưu video..."],
    ["failed", "Không lưu được video"], ["expired", "Video đã hết hạn"]] as const) {
    render(<CameraEventVideo event={{ ...base, video_status: state }} />)
    assert.ok(screen.getByText(label))
    assert.equal(screen.queryByRole("button", { name: /Xem video/ }), null)
    cleanup()
  }
})

test("expiry wins before the maintenance task updates the saved state", () => {
  assert.equal(cameraVideoState({ ...base, video_status: "ready", video_expires_at: "2000-01-01T00:00:00Z" }), "expired")
  assert.equal(cameraVideoDuration({ ...base, video_started_at: "2026-11-22T09:59:55Z", video_ended_at: "2026-11-22T10:00:10Z" }), "15.0 giây")
  assert.equal(cameraVideoDuration(base), null)
})

test("video URL is fetched only after opening and player is removed on close", async () => {
  const requests: string[] = []
  globalThis.fetch = async (input) => {
    requests.push(String(input))
    return Response.json({ url: "https://example.supabase.co/video.mp4?token=test", expires_at: "2099-01-01T00:00:00Z" })
  }
  render(<CameraEventVideo event={{ ...base, video_status: "ready" }} />)
  assert.equal(requests.length, 0)
  fireEvent.click(screen.getByRole("button", { name: /Xem video/ }))
  await waitFor(() => assert.ok(screen.getByLabelText("Video sự kiện ngã")))
  assert.deepEqual(requests, [`/api/camera-events/${base.id}/video`])
  const video = screen.getByLabelText("Video sự kiện ngã") as HTMLVideoElement
  assert.ok(video.controls)
  assert.equal(video.crossOrigin, "anonymous")
  assert.equal(video.getAttribute("preload"), "metadata")
  assert.equal(video.getAttribute("src"), "https://example.supabase.co/video.mp4?token=test")
  fireEvent.click(screen.getByRole("button", { name: "Close" }))
  await waitFor(() => assert.equal(screen.queryByLabelText("Video sự kiện ngã"), null))
})

test("failed playback can request a fresh signed URL", async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls++
    return Response.json({ url: `https://example.supabase.co/video.mp4?token=${calls}`, expires_at: "2099-01-01T00:00:00Z" })
  }
  render(<CameraEventVideo event={{ ...base, video_status: "ready" }} />)
  fireEvent.click(screen.getByRole("button", { name: /Xem video/ }))
  await waitFor(() => assert.ok(screen.getByLabelText("Video sự kiện ngã")))
  fireEvent.error(screen.getByLabelText("Video sự kiện ngã"))
  fireEvent.click(screen.getByRole("button", { name: "Tải lại video" }))
  await waitFor(() => assert.equal(screen.getByLabelText("Video sự kiện ngã").getAttribute("src"), "https://example.supabase.co/video.mp4?token=2"))
  assert.equal(calls, 2)
})

test("authorization errors are displayed without opening a video URL", async () => {
  globalThis.fetch = async () => Response.json({ error: "Bạn không còn quyền xem nhóm này" }, { status: 403 })
  render(<CameraEventVideo event={{ ...base, video_status: "ready" }} />)
  fireEvent.click(screen.getByRole("button", { name: /Xem video/ }))
  await waitFor(() => assert.ok(screen.getByRole("alert")))
  assert.ok(screen.getByText("Bạn không còn quyền xem nhóm này"))
  assert.equal(screen.queryByLabelText("Video sự kiện ngã"), null)
})
