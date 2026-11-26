import type { CameraChanges, CameraDetectionEvent, CameraDetections, CameraList, CameraSourceInput } from "@/lib/types/camera"
import { readCameraError } from "@/lib/cameras/errors"
import { UserFacingError } from "@/lib/utils/error-message"

export async function cameraRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init })
  if (!response.ok) {
    throw new UserFacingError(await readCameraError(response, "error"))
  }
  return response.status === 204 ? undefined as T : response.json()
}

function json(method: string, data: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }
}

export function getCameras(groupId: string) {
  return cameraRequest<CameraList>(`/api/cameras?group_id=${encodeURIComponent(groupId)}`)
}

export function getCameraEvents(groupId: string) {
  return cameraRequest<{ events: CameraDetectionEvent[] }>(`/api/camera-events?group_id=${encodeURIComponent(groupId)}`)
}

export function getCameraEventVideo(id: string, signal?: AbortSignal) {
  return cameraRequest<{ url: string; expires_at: string }>(
    `/api/camera-events/${encodeURIComponent(id)}/video`, { signal }
  )
}

export function getCameraDetections(id: string, signal: AbortSignal) {
  return cameraRequest<CameraDetections>(`/api/cameras/${encodeURIComponent(id)}/detections`, { signal })
}

export function addCamera(groupId: string, name: string, source: CameraSourceInput) {
  return cameraRequest("/api/cameras", json("POST", { group_id: groupId, name, source }))
}

export function updateCamera(id: string, changes: CameraChanges) {
  return cameraRequest(`/api/cameras/${encodeURIComponent(id)}`, json("PATCH", changes))
}

export function deleteCamera(id: string) {
  return cameraRequest(`/api/cameras/${encodeURIComponent(id)}`, { method: "DELETE" })
}

export function testCamera(groupId: string, source: CameraSourceInput) {
  return cameraRequest<{ message: string }>("/api/cameras/test", json("POST", { group_id: groupId, source }))
}
