"use client"

import { Invoice01Icon } from "@hugeicons/core-free-icons"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { cn } from "@/lib/utils"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { IconTile } from "@/src/components/shared/icon-tile"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { BillingWorkspace } from "./BillingWorkspace"
import { CaregiverBillingTransfers } from "./CaregiverBillingTransfers"
import styles from "./billing-workspace.module.css"

export default function BillingPage() {
  const auth = useCurrentUser()
  const group = useCareGroup()
  const accessError = group.refreshError ? (
    <LoadError message={group.refreshError} retry={group.refresh} />
  ) : null
  return (
    <div className={cn("workspace space-y-5", styles.workspace)}>
      <PageHeader
        title="Thanh toán chăm sóc"
        className="card-heading rounded-card border px-4 py-5 sm:px-6"
        leading={
          <IconTile
            icon={Invoice01Icon}
            className="size-11 sm:size-14 [&>svg]:size-6"
          />
        }
        description="Theo dõi tiền chăm sóc và các khoản thêm đã thanh toán."
        actions={
          !auth.loading &&
          !group.loading &&
          !auth.error &&
          !group.error &&
          auth.user &&
          group.currentGroup && (
            <GroupSelector
              groups={group.groups}
              value={group.currentGroupId}
              onChange={group.switchGroup}
              showSingle
              className="grid max-w-full grid-cols-[minmax(0,1fr)] gap-1.5 sm:max-w-64 [&>select]:w-full"
            />
          )
        }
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
          {accessError}
          <CaregiverBillingTransfers
            groupId={group.refreshError ? null : group.currentGroupId}
          />
          {group.currentGroup ? (
            <BillingWorkspace
              key={`${auth.user.id}:${group.currentGroup.id}`}
              groupId={group.currentGroup.id}
              userId={auth.user.id}
              isOwner={group.currentGroup.owner_id === auth.user.id}
              accessError={accessError}
            />
          ) : (
            <NoGroups />
          )}
        </>
      )}
    </div>
  )
}
