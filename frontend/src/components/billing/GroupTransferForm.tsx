import {
  Cancel01Icon,
  Delete02Icon,
  Undo02Icon,
} from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState, type SubmitEvent } from "react"
import { TRANSFER_QR_ACCEPT, validateTransferQr } from "@/lib/billing-transfers"
import { saveGroupTransferSettings } from "@/lib/services/billing-transfers"
import type {
  GroupTransferSettings,
  SavedBankAccount,
} from "@/lib/types/billing-transfers"
import { errorMessage } from "@/lib/utils/error-message"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormActions } from "@/src/components/ui/form-actions"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { TransferQrPreview } from "./TransferQrPreview"

type Draft = {
  previous: GroupTransferSettings | null
  accountId: string | null
  qr: File | null
  removeQr: boolean
}

export function GroupTransferForm({
  groupId,
  userId,
  settings,
  accounts,
  refreshing,
  onSaved,
  onReload,
}: {
  groupId: string
  userId: string
  settings: GroupTransferSettings | null
  accounts: SavedBankAccount[]
  refreshing: boolean
  onSaved: () => void
  onReload: () => void
}) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [qrError, setQrError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const value = draft ?? {
    previous: settings,
    accountId: settings?.bank_account_id ?? null,
    qr: null,
    removeQr: false,
  }
  const currentQr = value.previous?.qr_path ?? null
  const missingAccount =
    value.accountId !== null &&
    !accounts.some((account) => account.id === value.accountId)
  const changed =
    value.accountId !== (value.previous?.bank_account_id ?? null) ||
    !!value.qr ||
    value.removeQr

  function change(patch: Partial<Omit<Draft, "previous">>) {
    setDraft({ ...value, ...patch })
    setSaved(false)
    setError(null)
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || refreshing || !changed || missingAccount) return
    setBusy(true)
    setError(null)
    try {
      await saveGroupTransferSettings({
        groupId,
        userId,
        ...value,
      })
      onSaved()
      setDraft(null)
      setSaved(true)
    } catch (cause) {
      setError(errorMessage(cause, "Không thể lưu thông tin nhận chuyển khoản"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <fieldset disabled={busy || refreshing} className="space-y-3">
        <FormField label="Tài khoản nhận tiền">
          <NativeSelect
            value={value.accountId ?? ""}
            onChange={(event) =>
              change({ accountId: event.target.value || null })
            }
          >
            <option value="">Không chia sẻ tài khoản ngân hàng</option>
            {missingAccount && (
              <option value={value.accountId ?? ""} disabled>
                Tài khoản này đã bị xóa
              </option>
            )}
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.bank_name} · •••• {account.account_number.slice(-4)} ·{" "}
                {account.account_holder}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label={currentQr ? "Thay ảnh QR" : "Tải ảnh QR"}>
          <Input
            type="file"
            accept={TRANSFER_QR_ACCEPT}
            className="h-auto py-2"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              try {
                validateTransferQr(file)
                setQrError(null)
                change({ qr: file, removeQr: false })
              } catch (cause) {
                setQrError(errorMessage(cause, "Ảnh QR không hợp lệ."))
              }
            }}
          />
        </FormField>
        <p className="text-xs text-muted-foreground">
          JPG, PNG hoặc WebP, tối đa 10 MB.
        </p>
        <FeedbackMessage>{qrError}</FeedbackMessage>
        {value.qr ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="break-all">{value.qr.name}</span>
            <IconButton
              type="button"
              variant="outline"
              onClick={() => {
                setQrError(null)
                change({ qr: null })
              }}
              icon={Cancel01Icon}
              label="Bỏ ảnh QR vừa chọn"
            />
          </div>
        ) : (
          currentQr && (
            <div className="flex flex-wrap items-center gap-2">
              {value.removeQr ? (
                <p className="text-sm text-muted-foreground">
                  QR sẽ được gỡ khi lưu.
                </p>
              ) : (
                <TransferQrPreview key={currentQr} path={currentQr} />
              )}
              <IconButton
                type="button"
                variant="outline"
                onClick={() => change({ removeQr: !value.removeQr })}
                icon={value.removeQr ? Undo02Icon : Delete02Icon}
                label={value.removeQr ? "Giữ ảnh QR" : "Gỡ ảnh QR"}
              />
            </div>
          )
        )}
      </fieldset>
      <FeedbackMessage>{error}</FeedbackMessage>
      <FeedbackMessage variant="success">
        {saved && "Đã lưu thông tin nhận chuyển khoản."}
      </FeedbackMessage>
      {(draft || busy) && (
        <FormActions
          busy={busy}
          disabled={refreshing || !changed || missingAccount}
          confirmLabel="Lưu thông tin nhận tiền"
          onCancel={() => {
            setDraft(null)
            setError(null)
            setQrError(null)
            onReload()
          }}
        />
      )}
    </form>
  )
}
