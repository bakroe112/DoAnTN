import { Card } from "@/src/components/ui/card"
import { cn } from "@/lib/utils"

export interface ReportCounter {
  label: string
  value: string
  hint?: string
}
export function ReportCounters({
  items,
  label,
}: {
  items: ReportCounter[]
  label: string
}) {
  return (
    <dl
      aria-label={label}
      className={cn(
        "grid grid-cols-1 gap-3",
        items.length > 1 && "sm:grid-cols-2",
        items.length === 3 && "xl:grid-cols-3",
        items.length === 4 && "xl:grid-cols-4",
        items.length > 4 && "xl:grid-cols-5"
      )}
    >
      {items.map((item) => (
        <Card key={item.label} className="min-w-0 space-y-2 p-5">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="text-2xl font-semibold break-words tabular-nums">
            {item.value}
          </dd>
          {item.hint && (
            <div className="text-xs text-muted-foreground">{item.hint}</div>
          )}
        </Card>
      ))}
    </dl>
  )
}
