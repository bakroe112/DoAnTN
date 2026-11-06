import { Button } from "@/src/components/ui/button"
import { Skeleton } from "@/src/components/ui/skeleton"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import type { MedicationNotification } from "@/lib/notifications/history"
import { cn } from "@/lib/utils"

interface Props {
  items: MedicationNotification[]
  loading: boolean
  error: string | null
  busy: boolean
  onRetry: () => void
  onSelect: (item: MedicationNotification) => void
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
      {error && (
        <div role="alert" className="mb-4 space-y-2 text-sm text-destructive">
          <p>{error}</p>
          <Button variant="outline" onClick={onRetry}>
            Thử lại
          </Button>
        </div>
      )}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : !items.length && !error ? (
        <div className="py-14 text-center">
          <p className="font-medium">Chưa có thông báo</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Các lần nhắc uống thuốc sẽ được lưu tại đây.
          </p>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Lịch sử thông báo">
          {items.map((item) => {
            const date = formatMedicationDateTime(item.scheduled_time)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSelect(item)}
                  className={cn(
                    "w-full space-y-2 rounded-xl border p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60",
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
