"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useId, useRef, useState } from "react"
import { RECEIPT_ACCEPT, validateReceiptFile } from "@/lib/payment-receipts"
import { errorMessage } from "@/lib/utils/error-message"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"

export function ReceiptFileField({
  file,
  onChange,
  required = false,
  disabled = false,
}: {
  file: File | null
  onChange: (file: File | null) => void
  required?: boolean
  disabled?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const hint = useId()
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="space-y-2">
      <FormField
        label={
          required ? "Biên lai thanh toán" : "Biên lai thanh toán (tùy chọn)"
        }
      >
        <Input
          ref={input}
          type="file"
          accept={RECEIPT_ACCEPT}
          required={required}
          disabled={disabled}
          aria-describedby={hint}
          className="h-auto rounded-lg py-2"
          onChange={(event) => {
            const selected = event.target.files?.[0] ?? null
            setError(null)
            try {
              if (selected) validateReceiptFile(selected)
              onChange(selected)
            } catch (cause) {
              event.target.value = ""
              onChange(null)
              setError(errorMessage(cause, "Biên lai không hợp lệ."))
            }
          }}
        />
      </FormField>
      <p id={hint} className="text-xs text-muted-foreground">
        PDF, JPG, PNG hoặc WEBP; tối đa 10 MB.
      </p>
      {file && (
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 text-xs break-all text-muted-foreground">
            {file.name}
          </span>
          <IconButton
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={() => {
              if (input.current) input.current.value = ""
              setError(null)
              onChange(null)
            }}
            icon={Cancel01Icon}
            label="Bỏ tệp biên lai"
          />
        </div>
      )}
      <FeedbackMessage>{error}</FeedbackMessage>
    </div>
  )
}
