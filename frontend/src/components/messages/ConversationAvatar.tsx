import { cn } from "@/lib/utils"

export function ConversationAvatar({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase("vi-VN")

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full border bg-surface-secondary text-xs font-semibold text-muted-foreground",
        className
      )}
    >
      {initials || "TV"}
    </span>
  )
}
