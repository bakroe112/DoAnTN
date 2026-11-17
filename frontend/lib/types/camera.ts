export type CameraSourceType = "rtsp" | "onvif" | "mjpeg"
export type CameraStatus = "connecting" | "online" | "offline" | "disabled"

export interface Camera {
  id: string
  group_id: string
  name: string
  source_type: CameraSourceType
  enabled: boolean
  created_at: string
  updated_at: string
  status: CameraStatus
  last_frame_at: string | null
  detection_status: "starting" | "running" | "lagging" | "unavailable" | "disabled"
  detection_message: string | null
}

export interface CameraSourceInput {
  source_type: CameraSourceType
  address: string
  port?: number
  path: string
  username: string
  password: string
}

export interface CameraDetectionEvent {
  id: string
  group_id: string
  camera_id: string | null
  camera_name: string
  event_type: "fall" | "needs_check"
  occurred_at: string
  track_id: number | null
  confidence: number | null
}

export interface CameraList {
  cameras: Camera[]
  warning: string | null
}

export type CameraChanges = { name?: string; enabled?: boolean; source?: CameraSourceInput }
