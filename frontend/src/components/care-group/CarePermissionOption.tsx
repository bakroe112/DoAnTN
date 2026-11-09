import { useId, type ComponentProps } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"

export function CarePermissionOption({
  title,
  description,
  icon,
  checked,
  disabled,
  onChange,
}: {
  title: string
  description: string
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40",
        checked
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-background hover:border-primary/25 hover:bg-muted/40",
        disabled && "cursor-wait opacity-70"
      )}
    >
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
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full border border-border bg-input transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-[18px] after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  )
}
