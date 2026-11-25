import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import type { SavedBankAccount } from "@/lib/types/billing-transfers"
import { Button } from "@/src/components/ui/button"
import { BankAccountDialog } from "./BankAccountDialog"

export function SavedBankAccounts({
  accounts,
  onChanged,
}: {
  accounts: SavedBankAccount[]
  onChanged: () => void
}) {
  const [dialog, setDialog] = useState<{
    account: SavedBankAccount | null
    removing: boolean
  } | null>(null)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Tài khoản ngân hàng đã lưu</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDialog({ account: null, removing: false })}
        >
          Thêm tài khoản
        </Button>
      </div>
      {accounts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Bạn chưa lưu tài khoản ngân hàng.
        </p>
      ) : (
        <ul className="divide-y">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
            >
              <div className="min-w-0 break-words">
                <p className="font-medium">
                  {account.bank_name} · •••• {account.account_number.slice(-4)}
                </p>
                <p className="text-muted-foreground">
                  {account.account_holder}
                </p>
              </div>
              <div className="flex gap-2">
                <IconButton
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setDialog({ account, removing: false })}
                  icon={PencilEdit02Icon}
                  label={`Sửa tài khoản ngân hàng ${account.bank_name}`}
                />
                <IconButton
                  type="button"
                  variant="destructive-outline"
                  size="icon-sm"
                  onClick={() => setDialog({ account, removing: true })}
                  icon={Delete02Icon}
                  label={`Xóa tài khoản ngân hàng ${account.bank_name}`}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {dialog && (
        <BankAccountDialog
          {...dialog}
          onClose={() => setDialog(null)}
          onChanged={onChanged}
        />
      )}
    </div>
  )
}
