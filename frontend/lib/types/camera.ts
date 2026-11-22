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
  video_status?: "none" | "pending" | "ready" | "failed" | "expired"
  video_path?: string | null
  video_started_at?: string | null
  video_ended_at?: string | null
  video_expires_at?: string | null
}

export interface CameraList {
  cameras: Camera[]
  warning: string | null
}

export type CameraChanges = { name?: string; enabled?: boolean; source?: CameraSourceInput }

export interface CameraPoseTrack {
  track_id: number
  bbox: [number, number, number, number]
  keypoints: [number, number, number][]
  confidence: number | null
  is_fall: boolean
  suspected: boolean
  motion_score: number | null
  still_seconds: number
  suspect_threshold: number
  reason: string | null
}

export interface CameraDetections {
  pipeline_version?: number
  status: Camera["detection_status"]
  message: string | null
  age_seconds: number | null
  tracks: CameraPoseTrack[]
  captured_at?: string
  frame_width?: number
  frame_height?: number
  processing_ms?: number
  sample_fps?: number
  threshold?: number
  motion_threshold?: number
  min_keypoint_conf?: number
  statistics?: Record<string, number>
}
