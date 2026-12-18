import { UserFacingError } from "@/lib/utils/error-message"
import { readCameraError } from "./errors"
import { readCameraFrames } from "./read-camera-frames"

const FRAME_STREAM_TYPE = "application/vnd.hestia.camera-frames"

export function openCameraFrames(
  id: string, canvas: HTMLCanvasElement, signal: AbortSignal,
  onFrame: () => void, onFailure: (error: unknown) => void,
) {
  const context = canvas.getContext("2d")
  if (!context) {
    onFailure(new UserFacingError("Trình duyệt này chưa hỗ trợ hiển thị hình ảnh camera."))
    return
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: AbortController | undefined
  const poll = async () => {
    if (pending || signal.aborted || document.visibilityState === "hidden") return
    const request = new AbortController()
    pending = request
    let delay = 0
    let watchdog = setTimeout(() => request.abort(), 10000)
    const draw = async (jpeg: Blob) => {
      const bitmap = await createImageBitmap(jpeg)
      try {
        request.signal.throwIfAborted()
        if (canvas.width !== bitmap.width) canvas.width = bitmap.width
        if (canvas.height !== bitmap.height) canvas.height = bitmap.height
        context.drawImage(bitmap, 0, 0)
        clearTimeout(watchdog)
        watchdog = setTimeout(() => request.abort(), 5000)
        onFrame()
      } finally {
        bitmap.close()
      }
    }
    try {
      const response = await fetch(`/api/cameras/${encodeURIComponent(id)}/frame`, {
        signal: request.signal, cache: "no-store", headers: { Accept: FRAME_STREAM_TYPE },
      })
      if (!response.ok) {
        throw new UserFacingError(await readCameraError(response, "error", "Không thể tải hình ảnh camera."))
      }
      const contentType = response.headers.get("content-type")?.split(";", 1)[0]
      if (contentType === FRAME_STREAM_TYPE && response.body) {
        await readCameraFrames(response.body, (bytes) => draw(new Blob([bytes], { type: "image/jpeg" })))
      } else if (contentType === "image/jpeg") {
        await draw(await response.blob())
        delay = 750
      } else {
        throw new Error("Unexpected camera frame format")
      }
    } catch (error) {
      delay = 3000
      if (!signal.aborted && !document.hidden) onFailure(error)
    } finally {
      clearTimeout(watchdog)
      request.abort()
      pending = undefined
      if (!signal.aborted) timer = setTimeout(() => void poll(), delay)
    }
  }
  const resume = () => {
    clearTimeout(timer)
    if (document.visibilityState === "hidden") pending?.abort()
    else void poll()
  }
  signal.addEventListener("abort", () => {
    clearTimeout(timer)
    pending?.abort()
    document.removeEventListener("visibilitychange", resume)
    context.clearRect(0, 0, canvas.width, canvas.height)
  }, { once: true })
  document.addEventListener("visibilitychange", resume)
  void poll()
}
