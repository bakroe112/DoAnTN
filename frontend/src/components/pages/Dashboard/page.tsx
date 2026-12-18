"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useAccountAccess } from "@/lib/hooks/use-account-access"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { CreateGroupCard } from "@/src/components/care-group/CreateGroupCard"
import { GroupSelector } from "@/src/components/care-group/GroupState"
import { DashboardWorkspace } from "@/src/components/dashboard/DashboardWorkspace"
import styles from "@/src/components/dashboard/dashboard.module.css"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { ButtonLink } from "@/src/components/ui/button-link"
import { PageHeader } from "@/src/components/ui/page-header"

export default function DashboardContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const { role } = useAccountAccess()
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
      className={styles.groupSelector}
    />
  )

  if (auth.loading || group.loading) return <PageLoading />
  return (
    <div className={cn("workspace space-y-4", styles.workspace)}>
      <PageHeader
        className={styles.pageHeader}
        title="Tổng quan"
        actions={
          isOwner && !group.error && !group.refreshError && (
            <ButtonLink
              href="/elderly"
              variant="primary-outline"
              className={styles.headerAction}
            >
              Quản lý người cao tuổi
              <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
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
      {role === "owner" && !group.currentGroup && !group.error && (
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
