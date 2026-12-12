"use client"

import { FileViewIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import type { CaregiverCertificate } from "@/lib/types/caregiver"
import { DocumentPreview } from "./DocumentPreview"

export function CertificateList({
  certificates,
  actions,
}: {
  certificates: CaregiverCertificate[]
  actions?: (certificate: CaregiverCertificate) => React.ReactNode
}) {
  const [viewing, setViewing] = useState<CaregiverCertificate | null>(null)
  return (
    <div className="space-y-3">
      {!certificates.length && (
        <p className="text-sm text-muted-foreground">Chưa bổ sung chứng chỉ.</p>
      )}
      {certificates.map((certificate) => (
        <div key={certificate.id} className="space-y-2 card-background rounded-card border bg-card p-3">
          <p className="font-medium break-words">{certificate.name}</p>
          {certificate.issuer && (
            <p className="text-sm text-muted-foreground">
              Đơn vị cấp: {certificate.issuer}
            </p>
          )}
          {(certificate.issued_on || certificate.expires_on) && (
            <p className="text-xs text-muted-foreground">
              Ngày cấp: {certificate.issued_on ?? "Chưa cập nhật"} · Hết hạn:{" "}
              {certificate.expires_on ?? "Chưa cập nhật"}
            </p>
          )}
          <p className="text-xs break-all text-muted-foreground">
            {certificate.file_name} ·{" "}
            {(certificate.file_size / 1024 / 1024).toFixed(2)} MB
          </p>
          {certificate.deleting && (
            <p className="text-sm text-destructive">
              Đang chờ xóa tệp. Hãy thử xóa lại để hoàn tất.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <IconButton
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={certificate.deleting}
              onClick={() => setViewing(certificate)}
              icon={FileViewIcon}
              label={`Xem tệp chứng chỉ ${certificate.name}`}
            />
            {actions?.(certificate)}
          </div>
        </div>
      ))}
      {viewing && (
        <DocumentPreview
          key={viewing.id}
          certificate={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}
