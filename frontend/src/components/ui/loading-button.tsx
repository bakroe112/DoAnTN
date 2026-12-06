import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { HeartbeatTrace } from "./heartbeat-loader"

export function LoadingButton({
  pendingLabel,
  className,
  disabled,
  children,
  ...props
}: ComponentProps<typeof Button> & { pendingLabel?: string }) {
  return (
    <>
      <Button
        {...props}
        className={cn("relative disabled:aria-busy:opacity-100", className)}
        disabled={disabled || Boolean(pendingLabel)}
        aria-busy={pendingLabel ? true : props["aria-busy"]}
      >
        {pendingLabel ? (
          <>
            <span className="inline-flex min-w-0 items-center gap-[inherit] opacity-0">{children}</span>
            <span className="pointer-events-none absolute inset-0 grid place-items-center">
              <HeartbeatTrace compact />
            </span>
          </>
        ) : children}
      </Button>
      <span role="status" className="sr-only">{pendingLabel}</span>
    </>
  )
}
