import type { ReactNode } from "react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"

export function Disclosure({
  label,
  children,
  className,
}: {
  label: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <details className={cn("group/disclosure min-w-0", className)}>
      <summary className="flex min-h-10 list-none items-center justify-between gap-3 rounded-lg py-2 text-sm font-medium wrap-anywhere hover:text-brand-ink [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">{label}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform group-open/disclosure:rotate-180"
        />
      </summary>
      <div className="space-y-4 pt-2">{children}</div>
    </details>
  )
}
