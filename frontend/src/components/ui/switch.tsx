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
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-border bg-input transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-checked:border-primary data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50",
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
        className="pointer-events-none block size-[18px] translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-checked:translate-x-[22px]"
      />
    </SwitchPrimitive.Root>
  )
}
