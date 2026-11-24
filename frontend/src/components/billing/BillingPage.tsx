"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { BillingWorkspace } from "./BillingWorkspace"
import { CaregiverBillingTransfers } from "./CaregiverBillingTransfers"

export default function BillingPage() {
  const auth = useCurrentUser()
  const group = useCareGroup()
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
      <PageHeader
        title="Billing and Payroll"
        description="Theo dõi lịch sử thanh toán tiền chăm sóc và các khoản thêm cho caregiver."
      />
      {auth.loading || group.loading ? (
        <PageLoading />
      ) : auth.error ? (
        <LoadError message={auth.error} retry={auth.refresh} />
      ) : !auth.user ? (
        <EmptyState description="Vui lòng đăng nhập để xem lịch sử thanh toán." />
      ) : group.error ? (
        <LoadError message={group.error} retry={group.refresh} />
      ) : (
        <>
          {group.currentGroup && (
            <GroupSelector
              groups={group.groups}
              value={group.currentGroupId}
              onChange={group.switchGroup}
              showSingle
            />
          )}
          {group.refreshError ? (
            <LoadError message={group.refreshError} retry={group.refresh} />
          ) : null}
          <CaregiverBillingTransfers
            groupId={group.refreshError ? null : group.currentGroupId}
          />
          {group.currentGroup ? (
            <BillingWorkspace
              key={`${auth.user.id}:${group.currentGroup.id}`}
              groupId={group.currentGroup.id}
              userId={auth.user.id}
              canManage={
                !group.refreshError &&
                group.currentGroup.owner_id === auth.user.id
              }
            />
          ) : (
            <NoGroups />
          )}
        </>
      )}
    </div>
  )
}
