"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import { CreateGroupCard } from "@/src/components/care-group/CreateGroupCard"
import { GroupSelector } from "@/src/components/care-group/GroupState"
import { ElderlyCards } from "@/src/components/elderly/ElderlyCards"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { ButtonLink } from "@/src/components/ui/button-link"
import { PageHeader } from "@/src/components/ui/page-header"

export default function DashboardContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const elderly = useElderlyByGroup(group.currentGroupId)
  const isOwner = auth.user?.id === group.currentGroup?.owner_id

  if (group.loading) return <PageLoading />
  if (group.error)
    return (
      <div className="p-6">
        <LoadError message={group.error} retry={group.refresh} />
      </div>
    )
  if (!group.currentGroup)
    return (
      <div className="flex min-h-[70vh] items-center p-6">
        <CreateGroupCard
          onCreated={(id) => {
            group.switchGroup(id)
            group.refresh()
          }}
        />
      </div>
    )

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Dashboard"
        actions={
          isOwner && (
            <ButtonLink href="/elderly" variant="outline">
              Quản lý người cao tuổi
            </ButtonLink>
          )
        }
      />
      {auth.error && <LoadError message={auth.error} retry={auth.refresh} />}
      <GroupSelector
        groups={group.groups}
        value={group.currentGroupId}
        onChange={group.switchGroup}
      />
      <p className="text-sm text-muted-foreground">
        Đang xem:{" "}
        <span className="font-medium text-foreground">
          {group.currentGroup.name}
        </span>
      </p>
      {elderly.loading ? (
        <PageLoading />
      ) : elderly.error ? (
        <LoadError message={elderly.error} retry={elderly.refresh} />
      ) : (
        <ElderlyCards profiles={elderly.profiles} />
      )}
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/care-group" variant="outline">
          Quản lý nhóm
        </ButtonLink>
        <ButtonLink href="/medications" variant="outline">
          Theo dõi thuốc
        </ButtonLink>
      </div>
    </div>
  )
}
