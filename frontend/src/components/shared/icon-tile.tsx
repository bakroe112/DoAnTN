import { HugeiconsIcon } from "@hugeicons/react"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const tones = {
  brand: "bg-brand-soft text-brand-ink",
  info: "bg-info-soft text-info-ink",
  success: "bg-success-soft text-success-ink",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  neutral: "bg-surface-secondary text-muted-foreground",
}

export type IconTileTone = keyof typeof tones

export function IconTile({
  icon,
  tone = "brand",
  className,
}: {
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
  tone?: IconTileTone
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid size-10 shrink-0 place-items-center rounded-xl",
        tones[tone],
        className
      )}
    >
      <HugeiconsIcon icon={icon} className="size-5" strokeWidth={1.8} />
    </span>
  )
}
