"use client"

import type { ComponentProps } from "react"
import { Loading03Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "./button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"

type IconButtonProps = Omit<
  ComponentProps<typeof Button>,
  "aria-label" | "children" | "size"
> & {
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
  label: string
  size?: "icon-sm" | "icon" | "icon-lg"
  busyLabel?: string
}

export function IconButton({
  icon,
  label,
  size = "icon",
  type = "button",
  busyLabel,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        delay={300}
        render={
          <Button
            {...props}
            size={size}
            type={type}
            aria-label={busyLabel ?? label}
            aria-busy={busyLabel ? true : undefined}
          />
        }
      >
        <HugeiconsIcon
          icon={busyLabel ? Loading03Icon : icon}
          className={busyLabel ? "motion-safe:animate-spin" : undefined}
          aria-hidden="true"
          focusable="false"
        />
      </TooltipTrigger>
      <TooltipContent role="tooltip">
        <span className="min-w-0 wrap-break-word">{busyLabel ?? label}</span>
      </TooltipContent>
    </Tooltip>
  )
}
