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
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDialog({ account, removing: false })}
                >
                  Sửa
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDialog({ account, removing: true })}
                >
                  Xóa
                </Button>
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
