import { UserFacingError } from "@/lib/utils/error-message"
import { readCameraError } from "./errors"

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
  let pending = false
  const poll = async () => {
    if (pending || signal.aborted || document.visibilityState === "hidden") return
    pending = true
    let delay = 750
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(8000)])
    try {
      const response = await fetch(`/api/cameras/${encodeURIComponent(id)}/frame`, {
        signal: requestSignal, cache: "no-store",
      })
      if (!response.ok) {
        throw new UserFacingError(await readCameraError(response, "error", "Không thể tải hình ảnh camera."))
      }
      const bitmap = await createImageBitmap(await response.blob())
      try {
        requestSignal.throwIfAborted()
        if (canvas.width !== bitmap.width) canvas.width = bitmap.width
        if (canvas.height !== bitmap.height) canvas.height = bitmap.height
        context.drawImage(bitmap, 0, 0)
        onFrame()
      } finally {
        bitmap.close()
      }
    } catch (error) {
      delay = 3000
      if (!signal.aborted) onFailure(error)
    } finally {
      pending = false
      if (!signal.aborted) timer = setTimeout(() => void poll(), delay)
    }
  }
  const resume = () => {
    clearTimeout(timer)
    void poll()
  }
  signal.addEventListener("abort", () => {
    clearTimeout(timer)
    document.removeEventListener("visibilitychange", resume)
    context.clearRect(0, 0, canvas.width, canvas.height)
  }, { once: true })
  document.addEventListener("visibilitychange", resume)
  void poll()
}
