import type { CameraDetections } from "@/lib/types/camera"

export function CameraDetectionOverlay({ data }: { data: CameraDetections }) {
  if (!data.frame_width || !data.frame_height) return null
  return (
    <svg aria-label="Khung cảnh báo nhận diện ngã" role="img"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${data.frame_width} ${data.frame_height}`} preserveAspectRatio="xMidYMid meet">
      {data.tracks.map((track) => {
        const [x1, y1, x2, y2] = track.bbox
        const color = track.is_fall ? "#f87171" : track.suspected ? "#fbbf24" : "#34d399"
        return (
          <rect key={track.track_id} x={x1} y={y1}
            width={Math.max(0, x2 - x1)} height={Math.max(0, y2 - y1)}
            fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        )
      })}
    </svg>
  )
}
