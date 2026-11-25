"use client"

import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useRef, useState } from "react"
import type { CaregiverCertificate } from "@/lib/types/caregiver"
import { deleteCaregiverCertificate } from "@/lib/services/caregiver"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { CertificateEditor } from "./CertificateEditor"
import { CertificateList } from "./CertificateList"

export function CertificateManager({
  certificates,
  refresh,
}: {
  certificates: CaregiverCertificate[]
  refresh: () => void
}) {
  const [editing, setEditing] = useState<
    CaregiverCertificate | null | undefined
  >(undefined)
  const [deleting, setDeleting] = useState<CaregiverCertificate | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  async function remove() {
    if (!deleting || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError(null)
    try {
      await deleteCaregiverCertificate(deleting.id)
      setDeleting(null)
    } catch (reason) {
      setError(
        errorMessage(reason, "Không thể xóa chứng chỉ. Vui lòng thử lại.")
      )
      setDeleting(null)
    } finally {
      submitting.current = false
      setBusy(false)
      refresh()
    }
  }
  return (
    <section className="space-y-3 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Chứng chỉ</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => setEditing(null)}
        >
          Thêm chứng chỉ
        </Button>
      </div>
      <FeedbackMessage>{error}</FeedbackMessage>
      <CertificateList
        certificates={certificates}
        actions={(certificate) => (
          <>
            <IconButton
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={busy || certificate.deleting}
              onClick={() => setEditing(certificate)}
              icon={PencilEdit02Icon}
              label={`Sửa chứng chỉ ${certificate.name}`}
            />
            <IconButton
              type="button"
              variant="destructive-outline"
              size="icon-sm"
              disabled={busy}
              onClick={() => setDeleting(certificate)}
              icon={Delete02Icon}
              label={certificate.deleting ? `Thử xóa lại chứng chỉ ${certificate.name}` : `Xóa chứng chỉ ${certificate.name}`}
            />
          </>
        )}
      />
      {editing !== undefined && (
        <CertificateEditor
          certificate={editing}
          onClose={() => setEditing(undefined)}
          onSaved={refresh}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !submitting.current) setDeleting(null)
        }}
        title="Xóa chứng chỉ?"
        description={`Chứng chỉ ${deleting?.name ?? ""} và tệp đính kèm sẽ bị xóa.`}
        confirmLabel="Xóa chứng chỉ"
        busy={busy}
        onConfirm={remove}
      />
    </section>
  )
}
