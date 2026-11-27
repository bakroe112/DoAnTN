import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-transparent px-2.5 py-0.5 text-meta font-medium wrap-anywhere",
  {
    variants: {
      variant: {
        default:
          "bg-brand-soft text-brand-ink",
        secondary:
          "bg-info-soft text-info-ink",
        destructive:
          "bg-danger-soft text-danger-ink",
        outline: "border-border text-foreground",
        success:
          "bg-success-soft text-success-ink",
        warning:
          "bg-warning-soft text-warning-ink",
        pending:
          "bg-surface-secondary text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
