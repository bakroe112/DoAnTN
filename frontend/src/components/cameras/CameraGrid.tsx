import type { Camera } from "@/lib/types/camera"
import { CameraTile } from "./CameraTile"

export function CameraGrid({ cameras, paused = false }: { cameras: Camera[]; paused?: boolean }) {
  const enabled = cameras.filter((camera) => camera.enabled)
  if (!enabled.length) return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-2 bg-muted/60 px-6 text-center">
      <p className="font-medium">Chưa có camera đang bật</p>
      <p className="max-w-md text-sm text-muted-foreground">Thêm camera IP hoặc địa chỉ phát hình từ điện thoại để bắt đầu theo dõi.</p>
    </div>
  )
  return (
    <div aria-label="Camera của nhóm" className={`grid gap-px bg-border ${enabled.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"}`}>
      {enabled.map((camera, index) => (
        <CameraTile key={camera.id} camera={camera} paused={paused}
          className={enabled.length > 1 && enabled.length % 2 === 1 && index === enabled.length - 1 ? "sm:col-span-2" : ""} />
      ))}
    </div>
  )
}
