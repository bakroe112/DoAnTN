import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { DialogFooter } from "./dialog"

type Props = {
  busy?: boolean
  disabled?: boolean
  confirmLabel: string
  busyLabel?: string
  onCancel: () => void
  onConfirm?: () => void
  variant?: ComponentProps<typeof Button>["variant"]
  children?: ReactNode
  className?: string
}

function ActionButtons({
  busy,
  disabled,
  confirmLabel,
  busyLabel = "Đang lưu...",
  onCancel,
  onConfirm,
  variant,
  children,
}: Props) {
  return (
    <>
      {children}
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={onCancel}
      >
        Hủy
      </Button>
      <Button
        type={onConfirm ? "button" : "submit"}
        variant={variant}
        disabled={busy || disabled}
        onClick={onConfirm}
      >
        {busy ? busyLabel : confirmLabel}
      </Button>
    </>
  )
}

export function FormActions({ className, ...props }: Props) {
  return (
    <div
      className={cn("flex flex-wrap items-center justify-end gap-2", className)}
    >
      <ActionButtons {...props} />
    </div>
  )
}

export function DialogActions({ className, ...props }: Props) {
  return (
    <DialogFooter className={cn("gap-2", className)}>
      <ActionButtons {...props} />
    </DialogFooter>
  )
}
