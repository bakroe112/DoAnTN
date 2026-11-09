import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Skeleton } from "./skeleton"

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
    <div
      role="alert"
      className={cn(
        "rounded-xl bg-destructive/10 p-4 text-sm text-destructive",
        className
      )}
    >
      <p>{message}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={retry}
      >
        Thử lại
      </Button>
    </div>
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
  children = "Đang tải...",
  className,
  ...props
}: ComponentProps<"p">) {
  return (
    <p
      role="status"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    >
      {children}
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
    <div className={cn("space-y-2 text-sm text-muted-foreground", className)}>
      {title && <p className="font-medium text-foreground">{title}</p>}
      <p>{description}</p>
      {action && <div>{action}</div>}
    </div>
  )
}
