"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { CreateGroupCard } from "@/src/components/care-group/CreateGroupCard"
import { GroupSelector } from "@/src/components/care-group/GroupState"
import { DashboardWorkspace } from "@/src/components/dashboard/DashboardWorkspace"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { ButtonLink } from "@/src/components/ui/button-link"
import { PageHeader } from "@/src/components/ui/page-header"

export default function DashboardContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const isOwner = Boolean(
    auth.user &&
    group.currentGroup &&
    auth.user.id === group.currentGroup.owner_id
  )
  const groupSelector = group.groups.length > 0 && (
    <GroupSelector
      groups={group.groups}
      value={group.currentGroupId}
      onChange={group.switchGroup}
      showSingle
      className="grid gap-2 [&>select]:w-full"
    />
  )

  if (auth.loading || group.loading) return <PageLoading />
  return (
    <div className="workspace space-y-5">
      <PageHeader
        className="rounded-2xl border border-s-2 border-s-navigation-accent-foreground bg-linear-to-br from-card to-navigation-accent/55 px-4 py-5 sm:px-6"
        title="Tổng quan"
        description="Theo dõi công việc, hồ sơ chăm sóc, thuốc và thanh toán."
        actions={
          isOwner &&
          !group.error &&
          !group.refreshError && (
            <ButtonLink href="/elderly" variant="outline">
              Quản lý người cao tuổi
            </ButtonLink>
          )
        }
      />
      {auth.error && <LoadError message={auth.error} retry={auth.refresh} />}
      {group.error && <LoadError message={group.error} retry={group.refresh} />}
      {group.refreshError && (
        <LoadError message={group.refreshError} retry={group.refresh} />
      )}
      {(!auth.user || auth.error) && groupSelector}
      {!group.currentGroup && !group.error && (
        <CreateGroupCard
          onCreated={(id) => {
            group.switchGroup(id)
            group.refresh()
          }}
        />
      )}
      {auth.user && !auth.error && (
        <DashboardWorkspace
          key={auth.user.id}
          userId={auth.user.id}
          groupSelector={groupSelector}
          groupId={
            group.error || group.refreshError ? null : group.currentGroupId
          }
        />
      )}
    </div>
  )
}
