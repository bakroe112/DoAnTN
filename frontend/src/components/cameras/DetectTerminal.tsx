import type { CameraDetectionEvent } from "@/lib/types/camera"
import { LoadError } from "@/src/components/ui/resource-state"
import { CameraEventVideo } from "./CameraEventVideo"

export function DetectTerminal({ events, loading, error, retry }: {
  events: CameraDetectionEvent[]; loading: boolean; error: string | null; retry: () => void
}) {
  return (
    <section aria-labelledby="detect-terminal-heading" className="border-t bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h2 id="detect-terminal-heading" className="text-lg font-medium">Detect terminal</h2>
        <span className="text-xs text-muted-foreground">100 sự kiện gần nhất</span>
      </div>
      {error ? (
        <LoadError className="m-4" message={error} retry={retry} />
      ) : (
        <div role="log" aria-label="Lịch sử phát hiện" aria-live="polite" aria-relevant="additions"
          className="h-64 space-y-3 overflow-y-auto bg-muted/20 p-4 font-mono text-xs sm:h-72">
          {loading ? <p className="text-muted-foreground">Đang tải lịch sử...</p>
            : !events.length ? <p className="text-muted-foreground">Chưa có sự kiện phát hiện.</p> : null}
          {events.map((event) => (
            <div key={event.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <time dateTime={event.occurred_at} className="text-muted-foreground">
                {new Date(event.occurred_at).toLocaleString("vi-VN", { hour12: false })}
              </time>
              <span className="text-muted-foreground">→</span>
              <span className="font-sans font-medium">{event.camera_name}</span>
              <span className={event.event_type === "fall" ? "text-destructive" : "text-amber-700 dark:text-amber-300"}>
                {event.event_type === "fall" ? "Fall Detect" : "Cần kiểm tra"}
              </span>
              <CameraEventVideo event={event} />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
