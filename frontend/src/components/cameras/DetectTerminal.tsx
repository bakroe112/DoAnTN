import type { CameraDetectionEvent } from "@/lib/types/camera"
import { Badge } from "@/src/components/ui/badge"
import {
  EmptyState,
  LoadingState,
  LoadError,
} from "@/src/components/ui/resource-state"
import { CameraEventVideo } from "./CameraEventVideo"

export function DetectTerminal({
  events,
  loading,
  canPlayVideo,
  error,
  retry,
}: {
  events: CameraDetectionEvent[]
  loading: boolean
  canPlayVideo: boolean
  error: string | null
  retry: () => void
}) {
  return (
    <section
      aria-labelledby="detect-terminal-heading"
      className="min-w-0 overflow-hidden card-background rounded-card border bg-card"
    >
      <div className="space-y-1 border-b px-4 py-3">
        <h2 id="detect-terminal-heading" className="text-lg font-semibold">
          Lịch sử phát hiện
        </h2>
        <p className="text-meta text-muted-foreground">
          Tối đa 100 sự kiện gần nhất
        </p>
      </div>
      {error ? (
        <LoadError className="m-4" message={error} retry={retry} />
      ) : (
        <div
          role="log"
          tabIndex={0}
          aria-label="Lịch sử phát hiện"
          aria-live="polite"
          aria-relevant="additions"
          className="max-h-[28rem] space-y-2 overflow-y-auto p-4"
        >
          {loading ? (
            <LoadingState>Đang tải lịch sử...</LoadingState>
          ) : !events.length ? (
            <EmptyState description="Chưa có sự kiện phát hiện." />
          ) : null}
          <ul className="divide-y">
            {events.map((event) => (
              <li
                key={event.id}
                className="space-y-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className="mr-auto"
                    variant={
                      event.event_type === "fall" ? "destructive" : "warning"
                    }
                  >
                    {event.event_type === "fall"
                      ? "Phát hiện té ngã"
                      : "Cần kiểm tra"}
                  </Badge>
                  {canPlayVideo && <CameraEventVideo event={event} />}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-semibold wrap-anywhere">
                    {event.camera_name}
                  </p>
                  <time
                    dateTime={event.occurred_at}
                    className="shrink-0 text-meta text-muted-foreground tabular-nums"
                  >
                    {new Date(event.occurred_at).toLocaleString("vi-VN", {
                      hour12: false,
                    })}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
