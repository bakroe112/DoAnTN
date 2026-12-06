"use client"

import { useEffect, useState } from "react"
import { Video01Icon } from "@hugeicons/core-free-icons"
import { cameraVideoDuration, cameraVideoState } from "@/lib/cameras/event-video"
import { errorMessage } from "@/lib/utils/error-message"
import { getCameraEventVideo } from "@/lib/services/cameras"
import type { CameraDetectionEvent } from "@/lib/types/camera"
import { Button } from "@/src/components/ui/button"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingState } from "@/src/components/ui/resource-state"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog"

const stateLabels = {
  none: "Không có video",
  pending: "Đang lưu video...",
  failed: "Không lưu được video",
  expired: "Video đã hết hạn",
}

export function CameraEventVideo({ event }: { event: CameraDetectionEvent }) {
  const state = cameraVideoState(event)
  const duration = cameraVideoDuration(event)
  if (state !== "ready") {
    return <span className="font-sans text-muted-foreground text-sm">- {stateLabels[state]}</span>
  }

  return (
    <Dialog>
      <span className="inline-flex items-center gap-1.5 font-sans">
        <DialogTrigger
          render={
            <IconButton
              variant="outline"
              size="icon-sm"
              icon={Video01Icon}
              label={`Xem video ${event.camera_name} lúc ${new Date(event.occurred_at).toLocaleString("vi-VN")}`}
            />
          }
        />
        {duration && <span className="tabular-nums text-sm">{duration}</span>}
      </span>
      <DialogContent className="max-w-3xl">
        <DialogTitle>Video phát hiện ngã - {event.camera_name}</DialogTitle>
        <DialogDescription>
          {new Date(event.occurred_at).toLocaleString("vi-VN", { hour12: false })}
          {event.track_id != null ? ` · Mã theo dõi: ${event.track_id}` : ""}
          {duration ? ` · ${duration}` : ""}. Video được lưu trong 30 ngày.
        </DialogDescription>
        <VideoPlayer eventId={event.id} />
      </DialogContent>
    </Dialog>
  )
}

function VideoPlayer({ eventId }: { eventId: string }) {
  const [source, setSource] = useState<{ url: string; expires_at: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getCameraEventVideo(eventId, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setSource(result) },
      (cause) => {
        if (!controller.signal.aborted)
          setError(errorMessage(cause, "Không thể tải video. Vui lòng thử lại."))
      }
    )
    return () => controller.abort()
  }, [eventId, attempt])
  const retry = () => {
    setSource(null)
    setError(null)
    setAttempt((value) => value + 1)
  }
  return (
    <div className="space-y-3 font-sans">
      {error ? <div role="alert" className="space-y-2">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" onClick={retry}>Tải lại video</Button>
      </div> : source ? (
        <video key={source.url} crossOrigin="anonymous" controls playsInline preload="metadata" className="max-h-[65vh] w-full rounded-lg bg-black"
          aria-label="Video sự kiện ngã" src={source.url}
          onError={() => setError("Không thể phát video hoặc liên kết đã hết hạn. Vui lòng tải lại.")} />
      ) : <LoadingState>Đang tải video</LoadingState>}
    </div>
  )
}
