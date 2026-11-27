import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  actions,
  leading,
  className,
  titleClassName,
  descriptionClassName,
  as: Heading = "h1",
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  className?: string
  titleClassName?: string
  descriptionClassName?: string
  as?: "h1" | "h2" | "h3"
}) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}
    >
      {leading}
      <div className="min-w-0 flex-1 basis-44 space-y-1">
        <Heading
          className={cn(
            Heading === "h1"
              ? "text-page-title"
              : "text-lg font-semibold tracking-tight",
            "wrap-anywhere text-foreground",
            titleClassName
          )}
        >
          {title}
        </Heading>
        {description && (
          <p
            className={cn(
              "text-body max-w-[70ch] wrap-anywhere text-muted-foreground",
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
