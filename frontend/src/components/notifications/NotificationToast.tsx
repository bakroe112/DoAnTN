"use client"

import Link from "next/link"
import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, Notification01Icon } from "@hugeicons/core-free-icons"
import { cn } from "@/lib/utils"
import { Button } from "@/src/components/ui/button"

interface NotificationToastProps {
  title: string
  subtitle?: string
  description: string
  href?: string
  actionLabel?: string
  dismissLabel: string
  severity?: "default" | "warning" | "danger"
  icon?: typeof Notification01Icon
  onDismiss?: () => void
}

export function NotificationToast({
  title,
  subtitle,
  description,
  href,
  actionLabel,
  dismissLabel,
  severity = "default",
  icon = Notification01Icon,
  onDismiss,
}: NotificationToastProps) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  return (
    <div
      role={severity === "default" ? undefined : "alert"}
      aria-atomic="true"
      className={cn(
        "pointer-events-auto flex items-start gap-3 rounded-card border bg-popover p-4 text-sm text-popover-foreground shadow-md motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0 motion-safe:slide-in-from-right-4",
        severity === "default" && "border-primary/20",
        severity === "warning" && "border-risk-medium/40",
        severity === "danger" && "border-destructive/40"
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          severity === "default" && "bg-primary/10 text-primary",
          severity === "warning" &&
            "bg-risk-medium/10 text-amber-800 dark:text-risk-medium",
          severity === "danger" && "bg-destructive/10 text-destructive"
        )}
      >
        <HugeiconsIcon
          icon={icon}
          className="size-5"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">{title}</p>
        {subtitle && <p className="font-medium break-words">{subtitle}</p>}
        <p className="break-words text-muted-foreground">{description}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-1 self-stretch">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="-mt-1 -mr-1 text-muted-foreground"
          aria-label={dismissLabel}
          onClick={() => {
            setDismissed(true)
            onDismiss?.()
          }}
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Button>
        {href && actionLabel && (
          <Link
            href={href}
            className="inline-flex min-h-9 items-center rounded-full px-2 font-medium whitespace-nowrap text-primary underline-offset-4 transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  )
}
