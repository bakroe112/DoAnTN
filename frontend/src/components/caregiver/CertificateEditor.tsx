"use client"

import { useRef, useState, type FormEvent } from "react"
import type {
  CaregiverCertificate,
  CertificateDraft,
} from "@/lib/types/caregiver"
import { DOCUMENT_ACCEPT } from "@/lib/caregiver-validation"
import { saveCaregiverCertificate } from "@/lib/services/caregiver"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import {
  PersistentDialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog"

export function CertificateEditor({
  certificate,
  onClose,
  onSaved,
}: {
  certificate: CaregiverCertificate | null
  onClose: () => void
  onSaved: () => void
}) {
  const [draft, setDraft] = useState<CertificateDraft>({
    name: certificate?.name ?? "",
    issuer: certificate?.issuer ?? "",
    issued_on: certificate?.issued_on ?? null,
    expires_on: certificate?.expires_on ?? null,
  })
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setError(null)
    try {
      await saveCaregiverCertificate(draft, file, certificate?.id)
      onSaved()
      onClose()
    } catch (reason) {
      setError(errorMessage(reason, "Không thể lưu chứng chỉ"))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {certificate ? "Sửa chứng chỉ" : "Thêm chứng chỉ"}
          </DialogTitle>
          <DialogDescription>
            Chứng chỉ và tệp minh chứng do bạn cung cấp, chưa qua xét duyệt.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" aria-busy={saving}>
          <FormField label="Tên chứng chỉ" htmlFor="certificate-name">
            <Input
              id="certificate-name"
              value={draft.name}
              required
              disabled={saving}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </FormField>
          <FormField label="Đơn vị cấp (tùy chọn)" htmlFor="certificate-issuer">
            <Input
              id="certificate-issuer"
              value={draft.issuer}
              disabled={saving}
              onChange={(event) =>
                setDraft({ ...draft, issuer: event.target.value })
              }
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Ngày cấp (tùy chọn)" htmlFor="certificate-issued">
              <Input
                id="certificate-issued"
                type="date"
                value={draft.issued_on ?? ""}
                disabled={saving}
                onChange={(event) =>
                  setDraft({ ...draft, issued_on: event.target.value || null })
                }
              />
            </FormField>
            <FormField
              label="Ngày hết hạn (tùy chọn)"
              htmlFor="certificate-expires"
            >
              <Input
                id="certificate-expires"
                type="date"
                min={draft.issued_on ?? undefined}
                value={draft.expires_on ?? ""}
                disabled={saving}
                onChange={(event) =>
                  setDraft({ ...draft, expires_on: event.target.value || null })
                }
              />
            </FormField>
          </div>
          {certificate ? (
            <p className="text-sm break-all text-muted-foreground">
              Tệp: {certificate.file_name}. Để thay tệp, hãy xóa chứng chỉ và
              thêm lại.
            </p>
          ) : (
            <FormField
              label="Tệp chứng chỉ (PDF, JPG, PNG, WEBP; tối đa 10 MB)"
              htmlFor="certificate-file"
            >
              <Input
                id="certificate-file"
                type="file"
                accept={DOCUMENT_ACCEPT}
                required
                disabled={saving}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </FormField>
          )}
          <FeedbackMessage>{error}</FeedbackMessage>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu chứng chỉ"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
            >
              Hủy
            </Button>
          </div>
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
