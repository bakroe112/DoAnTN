"use client"

import { useRef, useState, type ReactNode, type SubmitEvent } from "react"
import { attachPaymentReceipt } from "@/lib/services/billing-receipts"
import { errorMessage } from "@/lib/utils/error-message"
import {
  PersistentDialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { DialogActions } from "@/src/components/ui/form-actions"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { ReceiptFileField } from "./ReceiptFileField"

export function ReceiptUploadDialog({
  paymentId,
  accessError,
  onClose,
  onSaved,
}: {
  paymentId: string
  accessError?: ReactNode
  onClose: () => void
  onSaved: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const saving = useRef(false)
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current || !file || accessError) return
    saving.current = true
    setBusy(true)
    setError(null)
    try {
      await attachPaymentReceipt(paymentId, file)
      onSaved()
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, "Không thể lưu biên lai. Vui lòng thử lại."))
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !saving.current) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tải biên lai thanh toán</DialogTitle>
          <DialogDescription>
            Đính kèm một biên lai cho khoản thanh toán đã ghi nhận.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <ReceiptFileField
            file={file}
            onChange={setFile}
            required
            disabled={busy}
          />
          <FeedbackMessage>{error}</FeedbackMessage>
          {accessError}
          <DialogActions
            busy={busy}
            disabled={!file || Boolean(accessError)}
            confirmLabel="Lưu biên lai"
            onCancel={onClose}
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
