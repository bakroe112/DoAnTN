"use client"

import { FileViewIcon, Upload01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState, type ReactNode } from "react"
import type { CaregiverPayment } from "@/lib/types/billing"
import { getPaymentReceiptUrl } from "@/lib/services/billing-receipts"
import { DocumentPreview } from "@/src/components/caregiver/DocumentPreview"
import { ReceiptUploadDialog } from "./ReceiptUploadDialog"

export function PaymentReceiptCell({
  payment,
  canManage,
  disabled,
  accessError,
  onChanged,
}: {
  payment: CaregiverPayment
  canManage: boolean
  disabled: boolean
  accessError?: ReactNode
  onChanged: () => void
}) {
  const [open, setOpen] = useState(false)
  const receipt = payment.receipt
  if (receipt)
    return (
      <>
        <IconButton
          variant="outline"
          size="icon-sm"
          onClick={() => setOpen(true)}
          icon={FileViewIcon}
          label="Xem biên lai"
        />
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
        <IconButton
          variant="outline"
          size="icon-sm"
          disabled={disabled || Boolean(accessError)}
          onClick={() => setOpen(true)}
          icon={Upload01Icon}
          label="Tải lên biên lai"
        />
      ) : (
        <span className="text-xs text-muted-foreground">Chưa có biên lai</span>
      )}
      {open && canManage && (
        <ReceiptUploadDialog
          paymentId={payment.id}
          accessError={accessError}
          onClose={() => setOpen(false)}
          onSaved={onChanged}
        />
      )}
    </>
  )
}
