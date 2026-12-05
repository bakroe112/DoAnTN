import { Card } from "@/src/components/ui/card"
import { cn } from "@/lib/utils"
import { IconTile, type IconTileTone } from "./icon-tile"
import type { ComponentProps } from "react"

export interface Metric {
  label: string
  value: string
  hint?: string
  tone?: IconTileTone
  icon?: ComponentProps<typeof IconTile>["icon"]
}
export function MetricGrid({
  items,
  label,
}: {
  items: Metric[]
  label: string
}) {
  return (
    <dl
      data-slot="metric-grid"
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
        <Card
          key={item.label}
          data-slot="metric-card"
          className={cn(
            "space-y-2 p-4 sm:p-5",
            item.tone === "brand" && "bg-brand-soft"
          )}
        >
          <dt className="flex items-center gap-2 text-sm font-medium wrap-anywhere text-muted-foreground">
            {item.icon && (
              <IconTile
                icon={item.icon}
                tone={item.tone}
                className="size-8 [&>svg]:size-4"
              />
            )}
            {item.label}
          </dt>
          <dd className="space-y-1">
            <p
              className={cn(
                "text-2xl font-semibold tracking-tight wrap-anywhere tabular-nums",
                item.tone === "brand" && "text-brand-ink"
              )}
            >
              {item.value}
            </p>
            {item.hint && (
              <p className="text-meta text-muted-foreground">{item.hint}</p>
            )}
          </dd>
        </Card>
      ))}
    </dl>
  )
}
