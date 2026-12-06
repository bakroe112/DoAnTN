import { cn } from "@/lib/utils"
import styles from "./heartbeat-loader.module.css"

export function HeartbeatTrace({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="heartbeat-trace"
      className={cn(
        styles.glow,
        compact ? "inline-block h-5 w-14 align-middle" : "block h-16 w-full max-w-64 text-brand-ink",
        className
      )}
    />
  )
}
