import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = ComponentProps<"label"> & { label: ReactNode }

export function FormField({ label, children, className, ...props }: Props) {
  return (
    <label className={cn("block min-w-0 space-y-1.5 text-sm wrap-anywhere", className)} {...props}>
      <span className="block font-medium">{label}</span>
      {children}
    </label>
  )
}
