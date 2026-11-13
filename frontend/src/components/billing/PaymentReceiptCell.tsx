"use client"

import { useState } from "react"
import type { CaregiverPayment } from "@/lib/types/billing"
import { getPaymentReceiptUrl } from "@/lib/services/billing-receipts"
import { Button } from "@/src/components/ui/button"
import { DocumentPreview } from "@/src/components/caregiver/DocumentPreview"
import { ReceiptUploadDialog } from "./ReceiptUploadDialog"

export function PaymentReceiptCell({
  payment,
  canManage,
  disabled,
  onChanged,
}: {
  payment: CaregiverPayment
  canManage: boolean
  disabled: boolean
  onChanged: () => void
}) {
  const [open, setOpen] = useState(false)
  const receipt = payment.receipt
  if (receipt)
    return (
      <>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Xem biên lai
        </Button>
        {open && (
          <DocumentPreview
            certificate={{
              id: payment.id,
              file_name: receipt.file_name,
              mime_type: receipt.mime_type,
              name: "Biên lai thanh toán",
            }}
            loadUrl={getPaymentReceiptUrl}
            onClose={() => setOpen(false)}
          />
        )}
      </>
    )
  return (
    <>
      {canManage ? (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          Tải biên lai
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground">Chưa có biên lai</span>
      )}
      {open && canManage && (
        <ReceiptUploadDialog
          paymentId={payment.id}
          onClose={() => setOpen(false)}
          onSaved={onChanged}
        />
      )}
    </>
  )
}
