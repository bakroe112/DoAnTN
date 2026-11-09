import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  actions,
  className,
  titleClassName,
  descriptionClassName,
  as: Heading = "h1",
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
  titleClassName?: string
  descriptionClassName?: string
  as?: "h1" | "h2" | "h3"
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className
      )}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <Heading
          className={cn("text-xl font-semibold break-words", titleClassName)}
        >
          {title}
        </Heading>
        {description && (
          <p
            className={cn(
              "text-sm text-muted-foreground",
              descriptionClassName
            )}
          >
            {description}
          </p>
        )}
      </div>
      {actions}
    </div>
  )
}
