import { useState, type SubmitEvent } from "react"
import { ACCOUNT_NUMBER_LIMIT, BANK_NAME_LIMIT } from "@/lib/billing-transfers"
import { useResource } from "@/lib/hooks/use-resource"
import {
  deleteBankAccount,
  getBankAccountGroups,
  saveBankAccount,
} from "@/lib/services/billing-bank-accounts"
import type {
  BankAccountFields,
  SavedBankAccount,
} from "@/lib/types/billing-transfers"
import { errorMessage } from "@/lib/utils/error-message"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { DialogActions } from "@/src/components/ui/form-actions"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"

const emptyFields = { bank_name: "", account_number: "", account_holder: "" }

export function BankAccountDialog({
  account,
  removing,
  onClose,
  onChanged,
}: {
  account: SavedBankAccount | null
  removing: boolean
  onClose: () => void
  onChanged: () => void
}) {
  const [id] = useState(() => account?.id ?? crypto.randomUUID())
  const [fields, setFields] = useState<BankAccountFields>(
    account ?? emptyFields
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const groups = useResource(
    account?.id ?? null,
    getBankAccountGroups,
    "Không thể tải danh sách nhóm đang dùng tài khoản."
  )
  const hasGroupError = groups.error || groups.refreshError
  const DialogRoot = removing ? Dialog : PersistentDialog
  const title = removing
    ? "Xóa tài khoản ngân hàng"
    : account
      ? "Sửa tài khoản ngân hàng"
      : "Thêm tài khoản ngân hàng"

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || groups.loading || groups.refreshing || hasGroupError) return
    setBusy(true)
    setError(null)
    try {
      if (removing) await deleteBankAccount(id)
      else await saveBankAccount(id, fields, account !== null)
      onChanged()
      onClose()
    } catch (cause) {
      setError(errorMessage(cause, "Không thể cập nhật tài khoản ngân hàng"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <DialogRoot
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {removing
              ? `${account?.bank_name} · ${account?.account_number}`
              : "Bạn có thể chọn lại tài khoản này ở bất kỳ nhóm chăm sóc nào của mình."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          {!removing && (
            <fieldset className="space-y-3" disabled={busy}>
              <FormField label="Tên ngân hàng">
                <Input
                  required
                  maxLength={BANK_NAME_LIMIT}
                  value={fields.bank_name}
                  onChange={(event) =>
                    setFields({ ...fields, bank_name: event.target.value })
                  }
                />
              </FormField>
              <FormField label="Số tài khoản">
                <Input
                  required
                  maxLength={ACCOUNT_NUMBER_LIMIT}
                  value={fields.account_number}
                  onChange={(event) =>
                    setFields({ ...fields, account_number: event.target.value })
                  }
                />
              </FormField>
              <FormField label="Tên chủ tài khoản">
                <Input
                  required
                  maxLength={BANK_NAME_LIMIT}
                  value={fields.account_holder}
                  onChange={(event) =>
                    setFields({ ...fields, account_holder: event.target.value })
                  }
                />
              </FormField>
            </fieldset>
          )}
          {groups.loading && (
            <LoadingState>Đang tải nhóm sử dụng tài khoản...</LoadingState>
          )}
          {hasGroupError && (
            <LoadError message={hasGroupError} retry={groups.refresh} />
          )}
          {!!groups.data?.length && !hasGroupError && (
            <div className="rounded-lg bg-muted p-3 text-sm">
              <p>
                {removing
                  ? "Tài khoản sẽ được gỡ khỏi các nhóm sau."
                  : "Thông tin mới sẽ áp dụng cho các nhóm sau."}
              </p>
              <ul className="mt-1 list-disc pl-5">
                {groups.data.map((group) => (
                  <li key={group.group_id}>
                    {group.group_name ?? "Nhóm đang tạm ngưng quyền truy cập"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <FeedbackMessage>{error}</FeedbackMessage>
          <DialogActions
            busy={busy}
            disabled={
              groups.loading || groups.refreshing || Boolean(hasGroupError)
            }
            confirmLabel={removing ? "Xóa tài khoản" : "Lưu tài khoản"}
            variant={removing ? "destructive" : "default"}
            onCancel={onClose}
          />
        </form>
      </DialogContent>
    </DialogRoot>
  )
}
