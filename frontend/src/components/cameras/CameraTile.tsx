"use client"

import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CctvCameraIcon, Maximize01Icon } from "@hugeicons/core-free-icons"
import { useCameraStream } from "@/lib/hooks/use-camera-stream"
import { useCameraDetections } from "@/lib/hooks/use-camera-detections"
import type { Camera } from "@/lib/types/camera"
import { cn } from "@/lib/utils"
import { CameraDetectionOverlay } from "./CameraDetectionOverlay"
import { useErrorToast } from "@/src/components/notifications/error-toasts"

export function CameraTile({ camera, paused, framesOnly, className }: {
  camera: Camera
  paused: boolean
  framesOnly: boolean
  className?: string
}) {
  const container = useRef<HTMLElement>(null)
  const [time, setTime] = useState("")
  const showErrorToast = useErrorToast()
  const { video, canvas, mode, live: streamLive, failed: streamFailed, message: streamMessage, retry } =
    useCameraStream(camera.id, camera.updated_at, !paused, framesOnly)
  const detections = useCameraDetections(camera.id, camera.updated_at, !paused && streamLive)
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleString("vi-VN", { hour12: false }))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  const live = !paused && streamLive && camera.status === "online"
  const sourceError = camera.status === "offline" && camera.detection_status === "starting"
    ? camera.detection_message : null
  const message = paused ? "Tạm ngừng phát. Đang xác minh quyền truy cập..."
    : sourceError ?? (!streamFailed && camera.status === "offline" ? "Mất tín hiệu camera. Đang kết nối lại..." : streamMessage)
  async function fullscreen() {
    const fullscreenVideo = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    try {
      if (container.current?.requestFullscreen) {
        await container.current.requestFullscreen()
      } else if (mode === "video" && fullscreenVideo?.webkitEnterFullscreen) {
        fullscreenVideo.webkitEnterFullscreen()
      } else {
        showErrorToast("Không thể phóng lớn camera", "Trình duyệt này chưa hỗ trợ chế độ toàn màn hình.")
      }
    } catch {
      showErrorToast("Không thể phóng lớn camera", "Vui lòng thử lại.")
    }
  }
  return (
    <article ref={container} data-camera-id={camera.id} aria-label={camera.name}
      className={cn("group relative isolate aspect-video overflow-hidden bg-muted dark:bg-stone-900", className)}>
      <video ref={video} autoPlay muted playsInline aria-label={`Video ${camera.name}`}
        className={cn("absolute inset-0 h-full w-full object-contain bg-black", (!live || mode !== "video") && "invisible")} />
      <canvas ref={canvas} role="img" aria-label={`Hình ảnh camera ${camera.name}`}
        className={cn("absolute inset-0 h-full w-full object-contain bg-black", (!live || mode !== "frames") && "invisible")} />
      {live && detections.fresh && detections.data && <CameraDetectionOverlay data={detections.data} />}
      {!live && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-muted-foreground">
        <HugeiconsIcon icon={CctvCameraIcon} className="size-8 opacity-40" />
        <p role="status" className={cn("max-w-xs text-xs sm:text-sm", !paused && (streamFailed || sourceError) && "text-destructive")}>{message}</p>
        {!paused && <button type="button" onClick={retry} className="text-xs underline underline-offset-4">Kết nối lại</button>}
      </div>}
      <span className={cn("absolute left-3 top-3 rounded-full px-2 py-1 text-meta font-medium",
        live ? "bg-success-soft text-success-ink" : "bg-card text-muted-foreground")}>{live ? (mode === "frames" ? streamMessage : "Đang phát") : "Chưa phát"}</span>
      <button type="button" aria-label={`Phóng lớn ${camera.name}`} onClick={fullscreen}
        className="absolute right-2 top-2 rounded-lg bg-black/40 p-2 text-white hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-primary">
        <HugeiconsIcon icon={Maximize01Icon} className="size-4" />
      </button>
      <div className={cn("pointer-events-none absolute right-3 bottom-3 text-right text-[10px] leading-snug sm:text-xs",
        live ? "rounded bg-black/55 px-2 py-1 text-white" : "text-muted-foreground")}>
        <p className="max-w-48 truncate font-medium">{camera.name}</p>
        <time suppressHydrationWarning>{time}</time>
      </div>
    </article>
  )
}
