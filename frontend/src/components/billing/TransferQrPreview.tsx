import { Download01Icon, QrCodeIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState, type ReactNode } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { getTransferQrUrl } from "@/lib/services/billing-transfers"
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"

export function TransferQrPreview({
  path,
  allowDownload = false,
  unavailable,
}: {
  path: string | null
  allowDownload?: boolean
  unavailable?: ReactNode
}) {
  return (
    <PersistentDialog>
      <span hidden={!path}>
        <DialogTrigger
          render={
            <IconButton
              type="button"
              variant="outline"
              icon={QrCodeIcon}
              label="Xem QR chuyển khoản"
            />
          }
        />
      </span>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mã QR chuyển khoản</DialogTitle>
        </DialogHeader>
        {path ? (
          <TransferQrImage key={path} path={path} allowDownload={allowDownload} />
        ) : (
          unavailable
        )}
      </DialogContent>
    </PersistentDialog>
  )
}

function TransferQrImage({
  path,
  allowDownload,
}: {
  path: string
  allowDownload: boolean
}) {
  const url = useResource(path, getTransferQrUrl, "Không thể tải ảnh QR.")
  const [imageError, setImageError] = useState(false)

  if (url.loading || url.refreshing)
    return <LoadingState>Đang tải ảnh QR...</LoadingState>
  const error =
    url.error ||
    url.refreshError ||
    (imageError && "Không thể hiển thị ảnh QR.")
  if (error)
    return (
      <LoadError
        message={error}
        retry={() => {
          setImageError(false)
          url.refresh()
        }}
      />
    )
  if (!url.data) return null

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- Private signed images load directly over CORS. */}
      <img
        src={url.data}
        alt="Mã QR chuyển khoản"
        width={320}
        height={320}
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        className="mx-auto h-auto max-h-[65dvh] max-w-full rounded-lg bg-white object-contain"
        onError={() => setImageError(true)}
      />
      {allowDownload && <TransferQrDownload path={path} />}
    </>
  )
}

function TransferQrDownload({ path }: { path: string }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function download() {
    setBusy(true)
    setFailed(false)
    try {
      const href = await getTransferQrUrl(path, true)
      const link = document.createElement("a")
      link.href = href
      link.download = ""
      link.referrerPolicy = "no-referrer"
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FeedbackMessage>
        {failed && "Không thể tải ảnh QR. Vui lòng thử lại."}
      </FeedbackMessage>
      <DialogFooter>
        <IconButton
          type="button"
          disabled={busy}
          onClick={() => void download()}
          busyLabel={busy ? "Đang tải ảnh QR..." : undefined}
          icon={Download01Icon}
          label="Tải ảnh QR"
        />
      </DialogFooter>
    </>
  )
}
