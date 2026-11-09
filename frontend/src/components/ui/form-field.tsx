import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = ComponentProps<"label"> & { label: ReactNode }

export function FormField({ label, children, className, ...props }: Props) {
  return (
    <label className={cn("block space-y-1 text-sm", className)} {...props}>
      <span className="block font-medium">{label}</span>
      {children}
    </label>
  )
}
