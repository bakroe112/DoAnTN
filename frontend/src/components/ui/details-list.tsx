import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function DetailsList({
  items,
  layout = "grid",
  className,
  valueClassName,
}: {
  items: { label: string; value: ReactNode; numeric?: boolean }[]
  layout?: "grid" | "list"
  className?: string
  valueClassName?: string
}) {
  return (
    <dl
      className={cn(
        layout === "grid" ? "grid gap-4 sm:grid-cols-2" : "space-y-3",
        "text-sm",
        className
      )}
    >
      {items.map(({ label, value, numeric }) => {
        const missing =
          value == null || (typeof value === "string" && !value.trim())
        return (
          <div key={label} className="min-w-0">
            <dt className="text-meta text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                "mt-1 font-medium wrap-anywhere whitespace-pre-wrap",
                numeric && "tabular-nums",
                valueClassName,
                missing && "font-normal text-muted-foreground"
              )}
            >
              {missing ? "Chưa cập nhật" : value}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
