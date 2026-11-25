"use client"

import { SearchAddIcon, SearchMinusIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import dynamic from "next/dynamic"
import { Component, useState, type ReactNode } from "react"
import type { CaregiverCertificate } from "@/lib/types/caregiver"
import { useResource } from "@/lib/hooks/use-resource"
import { getCaregiverDocumentUrl } from "@/lib/services/caregiver"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"

const PdfPreview = dynamic(() => import("./PdfPreview"), {
  ssr: false,
  loading: () => <LoadingState />,
})

function ImagePreview({
  url,
  name,
  onError,
}: {
  url: string
  name: string
  onError: () => void
}) {
  const [zoom, setZoom] = useState(1)
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex items-center gap-2">
        <IconButton
          variant="outline"
          disabled={zoom <= 0.5}
          onClick={() => setZoom(zoom - 0.25)}
          icon={SearchMinusIcon}
          label="Thu nhỏ"
        />
        <span className="text-sm">{Math.round(zoom * 100)}%</span>
        <IconButton
          variant="outline"
          disabled={zoom >= 3}
          onClick={() => setZoom(zoom + 0.25)}
          icon={SearchAddIcon}
          label="Phóng to"
        />
      </div>
      {!loaded && <LoadingState />}
      <div className="relative max-h-[65dvh] w-full min-w-0 overflow-auto rounded-xl bg-muted p-2 [contain:inline-size]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={name}
          crossOrigin="anonymous"
          onLoad={() => setLoaded(true)}
          onError={onError}
          className="mx-auto h-auto max-w-none"
          style={{ width: `${zoom * 100}%` }}
        />
      </div>
    </div>
  )
}

class PreviewBoundary extends Component<
  { children: ReactNode; retry: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <LoadError
        message="Không thể hiển thị tệp. Vui lòng thử lại."
        retry={this.props.retry}
      />
    ) : (
      this.props.children
    )
  }
}

export function DocumentPreview({
  certificate,
  onClose,
  loadUrl = getCaregiverDocumentUrl,
}: {
  certificate: Pick<
    CaregiverCertificate,
    "id" | "file_name" | "mime_type" | "name"
  >
  onClose: () => void
  loadUrl?: (id: string) => Promise<string>
}) {
  const resource = useResource(certificate.id, loadUrl, "Không thể mở tệp")
  const [revision, setRevision] = useState(0)
  const [previewFailed, setPreviewFailed] = useState(false)
  function retry() {
    setPreviewFailed(false)
    setRevision((value) => value + 1)
    resource.refresh()
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[95dvh] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto p-3 sm:p-6">
        <DialogHeader>
          <DialogTitle className="pr-6 break-all">
            {certificate.file_name}
          </DialogTitle>
          <DialogDescription>{certificate.name}</DialogDescription>
        </DialogHeader>
        {resource.loading || resource.refreshing ? (
          <LoadingState />
        ) : resource.error || resource.refreshError ? (
          <LoadError
            message={resource.error ?? resource.refreshError!}
            retry={retry}
          />
        ) : previewFailed ? (
          <LoadError
            message="Không thể hiển thị tệp. Vui lòng thử lại."
            retry={retry}
          />
        ) : (
          resource.data && (
            <PreviewBoundary key={revision} retry={retry}>
              {certificate.mime_type === "application/pdf" ? (
                <PdfPreview
                  url={resource.data}
                  onError={() => setPreviewFailed(true)}
                />
              ) : (
                <ImagePreview
                  key={resource.data}
                  url={resource.data}
                  name={certificate.name}
                  onError={() => setPreviewFailed(true)}
                />
              )}
            </PreviewBoundary>
          )
        )}
        <div>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
