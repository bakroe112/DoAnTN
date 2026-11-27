"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

export function Switch({
  className,
  onCheckedChange,
  ...props
}: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-control-border bg-control-border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 data-checked:border-brand-ink data-checked:bg-brand-ink data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
      onCheckedChange={(checked, details) => {
        if (
          details.event.target instanceof HTMLInputElement &&
          details.event.target.matches(":disabled")
        ) {
          details.cancel()
          return
        }
        onCheckedChange?.(checked, details)
      }}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-[18px] translate-x-0.5 rounded-full bg-card shadow-sm transition-transform data-checked:translate-x-[22px]"
      />
    </SwitchPrimitive.Root>
  )
}
