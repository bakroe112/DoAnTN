"use client"

import { useState, type ReactNode, type SubmitEvent } from "react"
import {
  billingToday,
  formatMoney,
  paymentAmounts,
  validatePaymentDraft,
} from "@/lib/billing"
import type { PaymentDraft } from "@/lib/types/billing"
import type { CareGroupMember } from "@/lib/types/care-group"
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
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Textarea } from "@/src/components/ui/textarea"
import { PaymentCareFields } from "./PaymentCareFields"
import { ReceiptFileField } from "./ReceiptFileField"
import { OwnerTransferDetails } from "./OwnerTransferDetails"
import { validateReceiptFile } from "@/lib/payment-receipts"

export function PaymentFormDialog({
  groupId,
  caregivers,
  busy,
  error,
  accessError,
  onClose,
  onSave,
  paymentRecorded = false,
}: {
  groupId: string
  caregivers: CareGroupMember[]
  busy: boolean
  error: string | null
  accessError: ReactNode
  onClose: () => void
  paymentRecorded?: boolean
  onSave: (id: string, draft: PaymentDraft, file: File | null) => Promise<boolean>
}) {
  const [id] = useState(() => crypto.randomUUID())
  const [draft, setDraft] = useState<PaymentDraft>(() => ({
    caregiver_id: caregivers.length === 1 ? caregivers[0].user_id : "",
    paid_on: billingToday(),
    billing_unit: "hour",
    quantity: "",
    unit_rate: "",
    period_start: billingToday(),
    period_end: billingToday(),
    payroll_month: "",
    extra: "0",
    notes: "",
  }))
  const [validation, setValidation] = useState<string | null>(null)
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const amounts = paymentAmounts(
    draft.billing_unit === "month" ? "1" : draft.quantity,
    draft.unit_rate,
    draft.extra
  )
  function change(patch: Partial<PaymentDraft>) {
    setDraft((value) => ({ ...value, ...patch }))
    setValidation(null)
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || accessError) return
    try {
      validatePaymentDraft(draft)
      if (receiptFile) validateReceiptFile(receiptFile)
      if (await onSave(id, draft, receiptFile)) onClose()
    } catch (cause) {
      setValidation(errorMessage(cause, "Thông tin thanh toán không hợp lệ."))
    }
  }
  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ghi nhận thanh toán</DialogTitle>
          <DialogDescription>
            Lưu khoản tiền đã thanh toán cho caregiver. Số tiền tính bằng VND.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy || paymentRecorded} className="space-y-4">
            <FormField label="Caregiver">
              <NativeSelect
                required
                value={draft.caregiver_id}
                onChange={(event) =>
                  change({ caregiver_id: event.target.value })
                }
              >
                <option value="">Chọn caregiver</option>
                {caregivers.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.profile?.full_name || "Caregiver"}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            {draft.caregiver_id && !paymentRecorded && (
              <OwnerTransferDetails
                key={draft.caregiver_id}
                groupId={groupId}
                caregiverId={draft.caregiver_id}
              />
            )}
            <FormField label="Ngày thanh toán">
              <Input
                required
                type="date"
                min="0001-01-01"
                max={billingToday()}
                value={draft.paid_on}
                onChange={(event) => change({ paid_on: event.target.value })}
              />
            </FormField>
            <PaymentCareFields draft={draft} onChange={change} />
            <FormField label="Extra - khoản thêm (VND)">
              <Input
                required
                type="number"
                min="0"
                max="1000000000000"
                step="1"
                value={draft.extra}
                onChange={(event) => change({ extra: event.target.value })}
              />
            </FormField>
            <FormField label="Ghi chú / nội dung khoản thêm">
              <Textarea
                maxLength={1000}
                rows={3}
                value={draft.notes}
                onChange={(event) => change({ notes: event.target.value })}
              />
            </FormField>
          </fieldset>
          <ReceiptFileField
            file={receiptFile}
            onChange={setReceiptFile}
            disabled={busy}
          />
          <dl
            aria-live="polite"
            className="space-y-2 rounded-xl bg-muted p-4 text-sm tabular-nums"
          >
            <div className="flex justify-between gap-3">
              <dt>Care delivery</dt>
              <dd>
                {formatMoney(
                  Number.isFinite(amounts.careDelivery)
                    ? amounts.careDelivery
                    : 0
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-3 font-semibold">
              <dt>Total</dt>
              <dd>
                {formatMoney(
                  Number.isFinite(amounts.total) ? amounts.total : 0
                )}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            Tổng = tiền chăm sóc + Extra. Khoản đã ghi nhận được giữ trong lịch
            sử thanh toán.
          </p>
          <FeedbackMessage>{validation || error}</FeedbackMessage>
          {accessError}
          <DialogActions
            busy={busy}
            disabled={Boolean(accessError)}
            confirmLabel={paymentRecorded ? "Lưu biên lai" : "Lưu thanh toán"}
            onCancel={onClose}
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
