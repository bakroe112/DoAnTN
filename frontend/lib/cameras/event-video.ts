import type { CameraDetectionEvent } from "@/lib/types/camera"

export function cameraVideoState(event: CameraDetectionEvent, now = Date.now()) {
  if (event.video_expires_at && Date.parse(event.video_expires_at) <= now) return "expired"
  return event.video_status ?? "none"
}

export function cameraVideoDuration(event: CameraDetectionEvent) {
  if (!event.video_started_at || !event.video_ended_at) return null
  const seconds = (Date.parse(event.video_ended_at) - Date.parse(event.video_started_at)) / 1000
  return Number.isFinite(seconds) && seconds > 0 ? `${seconds.toFixed(1)} giây` : null
}
