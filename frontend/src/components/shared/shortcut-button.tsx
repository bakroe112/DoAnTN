import type { ComponentProps } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { Button } from "@/src/components/ui/button"

type ShortcutButtonProps = Omit<ComponentProps<typeof Button>, "variant"> & {
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
}

export function ShortcutButton({
  icon,
  children,
  className,
  ...props
}: ShortcutButtonProps) {
  return (
    <Button
      {...props}
      variant="outline"
      className={cn(
        "h-auto min-h-24 w-28 flex-col gap-2 rounded-card bg-card px-3 py-4 text-center whitespace-normal",
        className
      )}
    >
      <HugeiconsIcon
        icon={icon}
        aria-hidden="true"
        className="size-7 text-brand-ink"
      />
      <span>{children}</span>
    </Button>
  )
}
