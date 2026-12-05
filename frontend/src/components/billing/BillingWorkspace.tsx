"use client"

import { useState, type ReactNode } from "react"
import { useBilling } from "@/lib/hooks/use-billing"
import type { BillingFilter } from "@/lib/types/billing"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
import { BillingHistory } from "./BillingHistory"
import { BillingSummary } from "./BillingSummary"
import { PaymentFormDialog } from "./PaymentFormDialog"
import { BillingFilters } from "./BillingFilters"

export function BillingWorkspace({
  groupId,
  userId,
  isOwner,
  accessError,
}: {
  groupId: string
  userId: string
  isOwner: boolean
  accessError: ReactNode
}) {
  const [filter, setFilter] = useState<BillingFilter>({
    month: "",
    workMonth: "",
    caregiverId: "",
    page: 0,
  })
  const [editor, setEditor] = useState(false)
  const billing = useBilling(groupId, userId, filter)
  const members = billing.members.data ?? []
  const caregivers = members.filter((member) => member.role === "caregiver")
  const active = caregivers.filter(
    (member) =>
      member.status === "active" && member.profile?.account_role === "caregiver"
  )
  const options = new Map(
    caregivers.map((member) => [
      member.user_id,
      member.profile?.full_name || "Caregiver",
    ])
  )
  for (const payee of billing.payees.data ?? [])
    if (!options.has(payee.caregiver_id))
      options.set(payee.caregiver_id, payee.caregiver_name)
  const canManage = isOwner && !accessError
  const disabled = billing.busy || billing.refreshing
  function change(patch: Partial<BillingFilter>) {
    setFilter((value) => ({ ...value, ...patch, page: 0 }))
  }
  return (
    <div className="space-y-5">
      <BillingFilters
        filter={filter}
        caregivers={[...options]}
        busy={billing.busy}
        refreshing={billing.refreshing}
        canManage={canManage}
        canRecord={
          !billing.members.loading &&
          !billing.members.error &&
          !billing.members.refreshError &&
          active.length > 0
        }
        onChange={change}
        onRefresh={() => {
          billing.refresh()
          billing.members.refresh()
          billing.payees.refresh()
        }}
        onCreate={() => {
          billing.clearFeedback()
          setEditor(true)
        }}
      />
      {!isOwner && (
        <p className="text-sm text-muted-foreground">
          Bạn đang xem các khoản thanh toán dành cho mình trong nhóm này.
        </p>
      )}
      {billing.members.error && (
        <LoadError
          message={billing.members.error}
          retry={billing.members.refresh}
        />
      )}
      {billing.members.refreshError && (
        <LoadError
          message={billing.members.refreshError}
          retry={billing.members.refresh}
        />
      )}
      {(billing.payees.error || billing.payees.refreshError) && (
        <LoadError
          message={billing.payees.error || billing.payees.refreshError || ""}
          retry={billing.payees.refresh}
        />
      )}
      {canManage &&
        !billing.members.loading &&
        !billing.members.error &&
        !caregivers.some((member) => member.status === "active") && (
          <p className="text-sm text-muted-foreground">
            Thêm caregiver đang hoạt động vào nhóm chăm sóc để ghi nhận thanh
            toán.
          </p>
        )}
      <FeedbackMessage variant="success">{billing.message}</FeedbackMessage>
      {billing.loading ? (
        <PageLoading />
      ) : billing.error ? (
        <LoadError message={billing.error} retry={billing.refresh} />
      ) : (
        billing.data && (
          <>
            {billing.refreshError && (
              <LoadError
                message={billing.refreshError}
                retry={billing.refresh}
              />
            )}
            <BillingSummary summary={billing.data.summary} isOwner={isOwner} />
            <BillingHistory
              rows={billing.data.payments}
              count={billing.data.summary.payment_count}
              page={filter.page}
              disabled={disabled}
              canManage={isOwner}
              accessError={accessError}
              onReceiptChanged={billing.refresh}
              onPage={(page) => setFilter((value) => ({ ...value, page }))}
            />
          </>
        )
      )}
      {editor && isOwner && (
        <PaymentFormDialog
          groupId={groupId}
          caregivers={active}
          busy={billing.busy}
          error={billing.mutationError}
          accessError={accessError}
          onClose={() => setEditor(false)}
          onSave={billing.save}
          paymentRecorded={billing.recordedId !== null}
        />
      )}
    </div>
  )
}
