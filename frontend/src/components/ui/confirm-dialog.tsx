"use client"

import type { ReactElement, ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon } from "@hugeicons/core-free-icons"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog"
import { DialogActions } from "./form-actions"
import { FeedbackMessage } from "./feedback-message"

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  busyLabel = "Đang xử lý...",
  busy = false,
  error,
  onConfirm,
  trigger,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  busyLabel?: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  trigger?: ReactElement
}) {
  function changeOpen(value: boolean) {
    if (!busy) onOpenChange(value)
  }
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-destructive/10 p-2">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                className="size-5 text-destructive"
                aria-hidden="true"
              />
            </span>
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <FeedbackMessage>{error}</FeedbackMessage>
        <DialogActions
          busy={busy}
          confirmLabel={confirmLabel}
          busyLabel={busyLabel}
          variant="destructive"
          onCancel={() => changeOpen(false)}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  )
}
