import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useEffect, useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { getTransferDetails } from "@/lib/services/billing-transfers"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { TransferQrPreview } from "./TransferQrPreview"

export function OwnerTransferDetails({
  groupId,
  caregiverId,
}: {
  groupId: string
  caregiverId: string
}) {
  const details = useResource(
    JSON.stringify([groupId, caregiverId]),
    getTransferDetails,
    "Không thể tải thông tin chuyển khoản."
  )
  const { refresh } = details
  const [copy, setCopy] = useState<{
    number: string
    succeeded: boolean
  } | null>(null)

  useEffect(() => {
    window.addEventListener("focus", refresh)
    return () => window.removeEventListener("focus", refresh)
  }, [refresh])

  if (details.loading || details.refreshing)
    return <LoadingState>Đang tải thông tin chuyển khoản...</LoadingState>
  const error = details.error || details.refreshError
  if (error) return <LoadError message={error} retry={refresh} />
  const transfer = details.data
  if (!transfer?.account_number && !transfer?.qr_path)
    return (
      <p className="text-sm text-muted-foreground">
        Caregiver chưa chia sẻ thông tin chuyển khoản cho nhóm này.
      </p>
    )

  async function copyAccountNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number)
      setCopy({ number, succeeded: true })
    } catch {
      setCopy({ number, succeeded: false })
    }
  }

  const accountNumber = transfer.account_number
  const copyStatus = copy?.number === accountNumber ? copy : null
  return (
    <section
      className="space-y-3 rounded-xl border p-3 text-sm"
      aria-label="Thông tin chuyển khoản"
    >
      <h3 className="font-medium">Thông tin chuyển khoản</h3>
      {accountNumber && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">Ngân hàng</dt>
          <dd className="break-words">{transfer.bank_name}</dd>
          <dt className="text-muted-foreground">Chủ tài khoản</dt>
          <dd className="break-words">{transfer.account_holder}</dd>
          <dt className="text-muted-foreground">Số tài khoản</dt>
          <dd className="break-all tabular-nums">{accountNumber}</dd>
        </dl>
      )}
      <div className="flex flex-wrap gap-2">
        {accountNumber && (
          <IconButton
            type="button"
            variant="outline"
            onClick={() => void copyAccountNumber(accountNumber)}
            icon={copyStatus?.succeeded ? Tick02Icon : Copy01Icon}
            label="Sao chép số tài khoản"
          />
        )}
        {transfer.qr_path && (
          <TransferQrPreview
            key={transfer.qr_path}
            path={transfer.qr_path}
            allowDownload
          />
        )}
      </div>
      <FeedbackMessage variant={copyStatus?.succeeded ? "success" : "error"}>
        {copyStatus &&
          (copyStatus.succeeded
            ? "Đã sao chép số tài khoản."
            : "Không thể sao chép. Bạn có thể chọn và sao chép số ở trên.")}
      </FeedbackMessage>
    </section>
  )
}
