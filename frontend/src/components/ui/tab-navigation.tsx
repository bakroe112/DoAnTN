"use client"

import type { ComponentProps, KeyboardEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

export function TabNavigation<T extends string>({
  items,
  value,
  onValueChange,
  label,
  idPrefix,
  className,
  tabClassName,
  icons,
}: {
  items: Record<T, string>
  value: T
  onValueChange: (value: T) => void
  label: string
  idPrefix: string
  className?: string
  tabClassName?: string
  icons?: Record<T, ComponentProps<typeof HugeiconsIcon>["icon"]>
}) {
  const keys = Object.keys(items) as T[]
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const index = keys.indexOf(value)
    let next: number
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % keys.length
        break
      case "ArrowLeft":
        next = (index - 1 + keys.length) % keys.length
        break
      case "Home":
        next = 0
        break
      case "End":
        next = keys.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    onValueChange(keys[next])
    event.currentTarget
      .querySelectorAll<HTMLElement>('[role="tab"]')
      [next]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={navigate}
      className={cn("flex min-w-0 flex-wrap gap-1.5", className)}
    >
      {keys.map((key) => (
        <Button
          key={key}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${key}`}
          aria-selected={value === key}
          aria-controls={`${idPrefix}-panel-${key}`}
          tabIndex={value === key ? 0 : -1}
          variant="ghost"
          className={cn(
            "min-h-10 max-w-full min-w-0 px-3.5 font-semibold whitespace-normal text-muted-foreground aria-selected:bg-brand-soft aria-selected:text-brand-ink",
            tabClassName
          )}
          onClick={() => onValueChange(key)}
        >
          {icons && <HugeiconsIcon icon={icons[key]} aria-hidden="true" />}
          {items[key]}
        </Button>
      ))}
    </div>
  )
}
