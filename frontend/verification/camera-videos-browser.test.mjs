import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, readFile, rmdir, unlink } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { after, before, test } from "node:test"
import { chromium } from "playwright"
import config from "../next.config.ts"

let browser, app, media, directory, video
const backend = fileURLToPath(new URL("../../backend/", import.meta.url))
const origin = (server) => `http://127.0.0.1:${server.address().port}`
const listen = (server) => new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
const close = (server) => server && new Promise((resolve) => server.close(resolve))

before(async () => {
  directory = await mkdtemp(join(tmpdir(), "camera-video-cors-"))
  const python = join(backend, process.platform === "win32" ? "venv/Scripts/python.exe" : "venv/bin/python")
  execFileSync(python, ["-c", `
import sys
from datetime import datetime, timezone
import cv2
import numpy as np
from app.cameras.video_buffer import VideoClip
from app.cameras.video_encoding import encode_clip
ok, data = cv2.imencode('.jpg', np.full((48,64,3), (40,90,180), dtype=np.uint8))
clip = VideoClip({'occurred_at':datetime.now(timezone.utc).isoformat()}, 0, 1,
                 frames=[(i/10, data.tobytes()) for i in range(21)])
encode_clip(clip, sys.argv[1])
`, directory], { cwd: backend, windowsHide: true, stdio: "pipe" })
  video = await readFile(join(directory, "video.mp4"))
  media = createServer((request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*")
    response.setHeader("Content-Type", "video/mp4")
    response.setHeader("Accept-Ranges", "bytes")
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? "")
    if (range) {
      const start = Number(range[1]), end = Math.min(Number(range[2] || video.length - 1), video.length - 1)
      response.writeHead(206, { "Content-Range": `bytes ${start}-${end}/${video.length}`, "Content-Length": end - start + 1 })
      response.end(video.subarray(start, end + 1))
    } else {
      response.writeHead(200, { "Content-Length": video.length })
      response.end(video)
    }
  })
  await listen(media)
  const globalHeaders = (await config.headers()).find((rule) => rule.source === "/(.*)").headers
  app = createServer((request, response) => {
    for (const { key, value } of globalHeaders) response.setHeader(key, value)
    response.setHeader("Content-Type", "text/html")
    const cors = request.url.includes("cors=1") ? 'crossorigin="anonymous"' : ""
    response.end(`<!doctype html><video controls preload="metadata" ${cors} src="${origin(media)}/fall.mp4"></video>`)
  })
  await listen(app)
  browser = await chromium.launch({ headless: true,
    ...(existsSync(chromium.executablePath()) ? {} : { channel: "chrome" }),
    args: ["--autoplay-policy=no-user-gesture-required"] })
})

after(async () => {
  await browser?.close()
  await Promise.all([close(app), close(media)])
  if (directory) {
    for (const name of ["video.mp4", "frames.mjpeg"]) await unlink(join(directory, name)).catch(() => {})
    await rmdir(directory)
  }
})

test("reproduces blocked cross-origin playback without CORS under the app's COEP headers", async () => {
  const page = await browser.newPage()
  const failures = []
  page.on("requestfailed", (request) => failures.push(request.failure()?.errorText))
  try {
    await page.goto(origin(app))
    assert.equal(await page.evaluate(() => crossOriginIsolated), true)
    await page.waitForFunction(() => document.querySelector("video").error !== null)
    assert.ok(failures.some((message) => message?.includes("ERR_BLOCKED_BY_RESPONSE")))
  } finally { await page.close() }
})

test("anonymous CORS allows H.264 playback and seeking with COEP still enabled", async () => {
  const page = await browser.newPage()
  try {
    await page.goto(`${origin(app)}/?cors=1`)
    await page.waitForFunction(() => document.querySelector("video").readyState >= 2)
    const state = await page.evaluate(async () => {
      const element = document.querySelector("video")
      await element.play()
      return { isolated: crossOriginIsolated, error: element.error, duration: element.duration, cors: element.crossOrigin }
    })
    assert.equal(state.isolated, true)
    assert.equal(state.error, null)
    assert.equal(state.cors, "anonymous")
    assert.ok(state.duration >= 2)
    await page.waitForFunction(() => document.querySelector("video").currentTime > .1)
    await page.evaluate(() => { const element = document.querySelector("video"); element.pause(); element.currentTime = 1 })
    await page.waitForFunction(() => {
      const element = document.querySelector("video")
      return !element.seeking && element.currentTime >= 1 && element.readyState >= 2
    })
  } finally { await page.close() }
})
