import type { CameraDetectionEvent } from "@/lib/types/camera"

export function cameraVideoState(event: CameraDetectionEvent, now = Date.now()) {
  if (event.video_expires_at && Date.parse(event.video_expires_at) <= now) return "expired"
  return event.video_status ?? "none"
}
