"use client"

import { useId, type ComponentProps } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { Switch } from "./switch"

type Props = Omit<ComponentProps<typeof Switch>, "children" | "className"> & {
  title: string
  description: string
  checked: boolean
  icon?: ComponentProps<typeof HugeiconsIcon>["icon"]
  className?: string
}

export function SwitchField({
  title,
  description,
  icon,
  checked,
  disabled,
  className,
  id: suppliedId,
  ...props
}: Props) {
  const generatedId = useId()
  const id = suppliedId ?? generatedId
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex items-center gap-3 rounded-card border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40",
        checked
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-background hover:border-primary/25 hover:bg-muted/40",
        disabled && "cursor-not-allowed opacity-70",
        className
      )}
    >
      {icon && (
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            checked
              ? "bg-primary/10 text-primary-dark dark:text-primary"
              : "bg-muted text-muted-foreground"
          )}
        >
          <HugeiconsIcon icon={icon} size={20} aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span id={`${id}-title`} className="block text-sm font-semibold">
          {title}
        </span>
        <span
          id={`${id}-description`}
          className="mt-1 block text-xs leading-relaxed text-muted-foreground"
        >
          {description}
        </span>
      </span>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        {...props}
      />
    </label>
  )
}
