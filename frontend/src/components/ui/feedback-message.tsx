import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

type Props = ComponentProps<"p"> & {
  variant?: "error" | "success" | "info"
}

export function FeedbackMessage({
  children,
  variant = "error",
  className,
  ...props
}: Props) {
  if (children == null || children === false || children === "") return null
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "text-sm",
        {
          error: "text-danger-ink",
          success: "text-success-ink",
          info: "text-muted-foreground",
        }[variant],
        className
      )}
      {...props}
    >
      {children}
    </p>
  )
}
