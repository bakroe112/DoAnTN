import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function DetailsList({
  items,
  layout = "grid",
  className,
}: {
  items: { label: string; value: ReactNode }[]
  layout?: "grid" | "list"
  className?: string
}) {
  return (
    <dl
      className={cn(
        layout === "grid" ? "grid gap-4 sm:grid-cols-2" : "space-y-3",
        "text-sm",
        className
      )}
    >
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt
            className={
              layout === "grid" ? "font-medium" : "text-muted-foreground"
            }
          >
            {label}
          </dt>
          <dd
            className={cn(
              "break-words whitespace-pre-wrap",
              layout === "grid" && "mt-1 text-muted-foreground"
            )}
          >
            {value == null || value === "" ? "Chưa cập nhật" : value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
