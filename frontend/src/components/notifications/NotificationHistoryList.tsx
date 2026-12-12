import { SkeletonList } from "@/src/components/ui/skeleton"
import { LoadError, EmptyState } from "@/src/components/ui/resource-state"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import type { AppNotification } from "@/lib/notifications/history"
import { cn } from "@/lib/utils"

interface Props {
  items: AppNotification[]
  loading: boolean
  error: string | null
  busy: boolean
  onRetry: () => void
  onSelect: (item: AppNotification) => void
}

export function NotificationHistoryList({
  items,
  loading,
  error,
  busy,
  onRetry,
  onSelect,
}: Props) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
      {error && <LoadError className="mb-4" message={error} retry={onRetry} />}
      {loading ? (
        <SkeletonList className="space-y-3" itemClassName="h-28 rounded-card" />
      ) : !items.length && !error ? (
        <EmptyState
          className="py-14 text-center"
          title="Chưa có thông báo"
          description="Thông báo nhắc uống thuốc và lịch hẹn sẽ được lưu tại đây."
        />
      ) : (
        <ul className="space-y-3" aria-label="Lịch sử thông báo">
          {items.map((item) => {
            const date = formatMedicationDateTime(item.scheduled_time)
            return (
              <li key={`${item.kind}:${item.id}`}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSelect(item)}
                  className={cn(
                    "w-full space-y-2 rounded-card border p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60",
                    !item.read_at && "border-primary/25 bg-primary/5"
                  )}
                >
                  <div className="flex items-center gap-2">
                    {!item.read_at && (
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        aria-label="Chưa đọc"
                      />
                    )}
                    <span className="font-semibold">{item.title}</span>
                  </div>
                  <p className="text-sm break-words text-muted-foreground">
                    {item.body}
                  </p>
                  <time
                    dateTime={item.scheduled_time}
                    className="block text-xs text-muted-foreground"
                  >
                    {date.time} · {date.date}
                  </time>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
