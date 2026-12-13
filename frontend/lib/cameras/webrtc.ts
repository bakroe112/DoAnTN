import { cameraRequest } from "@/lib/services/cameras"
import { UserFacingError } from "@/lib/utils/error-message"
import { readCameraError } from "./errors"

export function watchVideoFrames(
  video: HTMLVideoElement, signal: AbortSignal,
  onLive: () => void, onStalled: (message?: string) => void
) {
  let lastProgress = performance.now()
  let lastFrames = video.getVideoPlaybackQuality?.().totalVideoFrames ?? 0
  let lastTime = video.currentTime
  let live = false
  let stopped = false
  const stop = () => {
    stopped = true
    clearInterval(timer)
    signal.removeEventListener("abort", stop)
  }
  const timer = setInterval(() => {
    if (stopped || signal.aborted) return
    const now = performance.now()
    const frames = video.getVideoPlaybackQuality?.().totalVideoFrames
    const advancing = video.currentTime > lastTime || (frames !== undefined && frames > lastFrames)
    lastFrames = frames ?? 0
    lastTime = video.currentTime
    if (document.visibilityState === "hidden") {
      lastProgress = now
      return
    }
    if (!video.paused && video.readyState >= 2 && advancing) {
      lastProgress = now
      if (!live) { live = true; onLive() }
    }
    if (now - lastProgress >= 10000) {
      stop()
      onStalled("Video ngừng cập nhật. Đang kết nối lại...")
    }
  }, 1000)
  signal.addEventListener("abort", stop, { once: true })
  if (signal.aborted) stop()
  return stop
}

export function waitForIce(peer: RTCPeerConnection, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer)
      peer.removeEventListener("icegatheringstatechange", check)
      signal.removeEventListener("abort", abort)
      if (error) reject(error)
      else resolve()
    }
    const check = () => { if (peer.iceGatheringState === "complete") finish() }
    const abort = () => finish(new DOMException("Aborted", "AbortError"))
    const timer = setTimeout(() => finish(new UserFacingError("Không thể thiết lập kết nối mạng camera.")), 10000)
    peer.addEventListener("icegatheringstatechange", check)
    signal.addEventListener("abort", abort, { once: true })
    if (signal.aborted) abort()
    else check()
  })
}

export async function openCameraStream(
  id: string, video: HTMLVideoElement, signal: AbortSignal,
  onConnected: () => void, onFailure: (message?: string) => void
) {
  if (typeof RTCPeerConnection === "undefined")
    throw new UserFacingError("Trình duyệt này chưa hỗ trợ phát trực tiếp camera.")
  const endpoint = `/api/cameras/${encodeURIComponent(id)}/webrtc`
  const config = await cameraRequest<RTCConfiguration>(endpoint, { signal })
  signal.throwIfAborted()
  const peer = new RTCPeerConnection(config)
  let stopMonitoring: (() => void) | undefined
  const close = () => {
    stopMonitoring?.()
    peer.onconnectionstatechange = null
    peer.ontrack = null
    peer.close()
    if (video.srcObject) video.srcObject = null
    signal.removeEventListener("abort", close)
  }
  signal.addEventListener("abort", close, { once: true })
  peer.ontrack = (event) => {
    if (signal.aborted) return
    video.srcObject = event.streams[0] ?? new MediaStream([event.track])
    video.play().catch(() => {
      if (!signal.aborted) onFailure("Không thể phát video. Đang kết nối lại...")
    })
  }
  peer.onconnectionstatechange = () => {
    if (signal.aborted) return
    if (peer.connectionState === "connected" && !stopMonitoring)
      stopMonitoring = watchVideoFrames(video, signal, onConnected, onFailure)
    if (["failed", "disconnected", "closed"].includes(peer.connectionState)) onFailure()
  }
  try {
    peer.addTransceiver("video", { direction: "recvonly" })
    await peer.setLocalDescription(await peer.createOffer())
    await waitForIce(peer, signal)
    const response = await fetch(endpoint, { method: "POST", signal, cache: "no-store",
      headers: { "Content-Type": "application/sdp" }, body: peer.localDescription!.sdp })
    if (!response.ok) {
      throw new UserFacingError(await readCameraError(response, "error", "Không thể phát camera."))
    }
    const sdp = await response.text()
    signal.throwIfAborted()
    await peer.setRemoteDescription({ type: "answer", sdp })
  } catch (error) {
    close()
    throw error
  }
}
