import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { IconTile } from "./icon-tile"

const styles = {
  danger: { icon: Alert02Icon, surface: "bg-danger-soft text-danger-ink" },
  warning: { icon: Alert02Icon, surface: "bg-warning-soft text-warning-ink" },
  info: { icon: InformationCircleIcon, surface: "bg-info-soft text-info-ink" },
  success: {
    icon: CheckmarkCircle02Icon,
    surface: "bg-success-soft text-success-ink",
  },
}

export function Callout({
  title,
  children,
  tone = "info",
  role,
  className,
}: {
  title?: ReactNode
  children: ReactNode
  tone?: keyof typeof styles
  role?: "alert" | "status"
  className?: string
}) {
  const { icon, surface } = styles[tone]
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-2xl p-4 sm:p-5",
        surface,
        className
      )}
    >
      <IconTile icon={icon} tone={tone} className="size-6 bg-transparent" />
      <div className="min-w-0 flex-1 space-y-2 text-sm leading-relaxed wrap-anywhere">
        {title}
        {children}
      </div>
    </div>
  )
}
