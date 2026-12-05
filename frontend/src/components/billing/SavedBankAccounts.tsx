import {
  Add01Icon,
  BankIcon,
  Delete02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import type { SavedBankAccount } from "@/lib/types/billing-transfers"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import { EmptyState } from "@/src/components/ui/resource-state"
import { BankAccountDialog } from "./BankAccountDialog"
import styles from "./billing-workspace.module.css"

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
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDialog({ account: null, removing: false })}
        >
          <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
          Thêm tài khoản
        </Button>
      </div>
      {accounts.length === 0 ? (
        <EmptyState description="Bạn chưa lưu tài khoản ngân hàng." />
      ) : (
        <ul className="grid gap-3">
          {accounts.map((account) => (
            <li key={account.id} className={styles.panel}>
              <h4 className={styles.panelTitle}>
                <HugeiconsIcon icon={BankIcon} aria-hidden="true" />
                {account.bank_name}
              </h4>
              <div className={styles.panelBody}>
                <DetailsList
                  className="flex flex-wrap gap-x-6 gap-y-3"
                  items={[
                    { label: "Chủ tài khoản", value: account.account_holder },
                    {
                      label: "Số tài khoản",
                      value: `•••• ${account.account_number.slice(-4)}`,
                      numeric: true,
                    },
                  ]}
                />
              </div>
              <div className="mx-4 flex gap-2 border-t py-3">
                <IconButton
                  type="button"
                  variant="primary-outline"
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
