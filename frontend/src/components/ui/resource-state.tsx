import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { HeartbeatTrace } from "./heartbeat-loader"
import { Skeleton } from "./skeleton"
import { Callout } from "../shared/callout"

export function LoadError({
  message,
  retry,
  className,
}: {
  message: string
  retry: () => void
  className?: string
}) {
  return (
    <Callout tone="danger" className={className}>
      <p role="alert">{message}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="bg-card text-foreground"
        onClick={retry}
      >
        Thử lại
      </Button>
    </Callout>
  )
}

export function PageLoading() {
  return (
    <div role="status" aria-label="Đang tải" className="space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40" />
    </div>
  )
}

export function LoadingState({
  children = "Đang tải",
  className,
  compact = false,
  ...props
}: ComponentProps<"p"> & { compact?: boolean }) {
  return (
    <p
      role="status"
      className={cn("grid place-items-center", compact ? "py-1 text-brand-ink" : "px-2 py-4", className)}
      {...props}
    >
      <span className="sr-only">{children}</span>
      <HeartbeatTrace compact={compact} />
    </p>
  )
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title?: string
  description: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-2 rounded-xl bg-surface-secondary px-4 py-3 text-sm leading-relaxed text-muted-foreground wrap-anywhere", className)}>
      {title && <p className="font-medium text-foreground">{title}</p>}
      <p>{description}</p>
      {action && <div>{action}</div>}
    </div>
  )
}
