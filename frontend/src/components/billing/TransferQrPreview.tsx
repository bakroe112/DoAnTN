import { useState } from "react"
import { Download01Icon, QrCodeIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useResource } from "@/lib/hooks/use-resource"
import { getTransferQrUrl } from "@/lib/services/billing-transfers"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"

export function TransferQrPreview({
  path,
  allowDownload = false,
}: {
  path: string
  allowDownload?: boolean
}) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button type="button" variant="outline" size="sm" />}
      >
        <HugeiconsIcon icon={QrCodeIcon} aria-hidden="true" />
        Xem QR
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mã QR chuyển khoản</DialogTitle>
        </DialogHeader>
        <TransferQrImage path={path} allowDownload={allowDownload} />
      </DialogContent>
    </Dialog>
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
        <Button type="button" disabled={busy} onClick={() => void download()}>
          <HugeiconsIcon icon={Download01Icon} aria-hidden="true" />
          {busy ? "Đang tải ảnh..." : "Tải ảnh"}
        </Button>
      </DialogFooter>
    </>
  )
}
