"use client"

import { useEffect, useState } from "react"
import { listAccounts } from "@/lib/services/community/admin"
import { communityWrite } from "@/lib/services/community/entries"
import { useResource } from "@/lib/hooks/use-resource"
import { useCommunityAction } from "@/lib/hooks/use-community"
import type { ManagedAccount } from "@/lib/types/community"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { LoadError, LoadingState, EmptyState } from "@/src/components/ui/resource-state"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { Pagination } from "./CommunityShared"
import { CreateAccount } from "./CreateAccount"
import { AccountInfoDialog } from "./AccountInfoDialog"
import { AdminContactDialog } from "./AdminContactDialog"

export function AdminAccounts() {
  const [term, setTerm] = useState("")
  const [page, setPage] = useState(0)
  const [change, setChange] = useState<ManagedAccount | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const resource = useResource(JSON.stringify({ term, page }), listAccounts, "Không thể tải tài khoản")
  const action = useCommunityAction()
  const refresh = resource.refresh
  useEffect(() => {
    window.addEventListener("care-discipline-changed", refresh)
    return () => window.removeEventListener("care-discipline-changed", refresh)
  }, [refresh])
  return (
    <section className="space-y-4">
      <CreateAccount onCreated={resource.refresh} />
      <FormField label="Tìm theo tên hoặc email">
        <Input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setPage(0)
          }}
        />
      </FormField>
      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : resource.data?.length ? (
        <ul className="divide-y card-background rounded-card border bg-card">
          {resource.data.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold wrap-anywhere">{a.full_name}</p>
                <p className="text-sm wrap-anywhere text-muted-foreground">{a.email}</p>
                <p className="text-sm">
                  {a.is_admin ? "Admin" : a.account_role === "owner" ? "Người nhà" : "Người chăm sóc"} ·{" "}
                  {a.permanent ? "Khóa vĩnh viễn" : a.locked ? "Đã khóa" : "Hoạt động"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setSelected(a.id)}>
                  Xem thông tin
                </Button>
                {!a.is_admin && !a.locked && <AdminContactDialog id={a.id} name={a.full_name} />}
                {!a.permanent && <Button variant="outline" onClick={() => setChange(a)}>
                  {a.locked ? "Mở khóa" : "Khóa tài khoản"}
                </Button>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState description="Không có tài khoản phù hợp." />
      )}
      <Pagination page={page} hasNext={resource.data?.length === 20} onChange={setPage} />
      <AccountInfoDialog accountId={selected} onClose={() => setSelected(null)} />
      <ConfirmDialog
        open={Boolean(change)}
        onOpenChange={(v) => {
          if (!v) setChange(null)
        }}
        title={change?.locked ? "Mở khóa tài khoản?" : "Khóa tài khoản?"}
        description={change ? `${change.full_name}: ${change.locked ? "Mở khóa" : "Khóa tài khoản"}.` : ""}
        confirmLabel="Xác nhận thay đổi"
        busy={action.busy}
        error={action.error}
        onConfirm={() =>
          action.run(async () => {
            if (!change) return
            await communityWrite("account", { id: change.id, locked: !change.locked })
            setChange(null)
            resource.refresh()
            window.dispatchEvent(new Event("community-account-changed"))
          })
        }
      />
    </section>
  )
}
