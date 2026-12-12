"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { CareGroupMembers } from "@/src/components/care-group/CareGroupMembers"
import { DeleteGroupDialog } from "@/src/components/care-group/DeleteGroupDialog"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"
import { UserGroupIcon } from "@hugeicons/core-free-icons"
import { IconTile } from "@/src/components/shared/icon-tile"
import { cn } from "@/lib/utils"
import styles from "@/src/components/care-group/care-group.module.css"

export default function CareGroupContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const isOwner = Boolean(
    auth.user && auth.user.id === group.currentGroup?.owner_id
  )

  if (group.loading) return <PageLoading />
  if (group.error)
    return (
      <div className="workspace">
        <LoadError message={group.error} retry={group.refresh} />
      </div>
    )
  if (!group.currentGroup)
    return (
      <div className="workspace">
        <NoGroups />
      </div>
    )

  return (
    <div className={cn("workspace space-y-5", styles.workspace)}>
      <PageHeader
        title="Quản lý nhóm chăm sóc"
        className="card-background rounded-card border bg-card px-4 py-5 sm:px-6"
        leading={
          <IconTile
            icon={UserGroupIcon}
            className="size-11 sm:size-14 [&>svg]:size-6"
          />
        }
        metadata={
          <>
            <span className="font-semibold text-foreground">
              {group.currentGroup.name}
            </span>
            {" · "}
            Tạo ngày{" "}
            {new Date(group.currentGroup.created_at).toLocaleDateString(
              "vi-VN"
            )}
          </>
        }
        actions={
          <div className="flex max-w-full min-w-0 flex-wrap items-end gap-3">
            <GroupSelector
              groups={group.groups}
              value={group.currentGroupId}
              onChange={group.switchGroup}
              className="grid max-w-full grid-cols-[minmax(0,1fr)] gap-1.5 sm:max-w-64 [&>select]:w-full"
            />
            {isOwner && (
              <DeleteGroupDialog
                key={group.currentGroup.id}
                group={group.currentGroup}
                onDeleted={() => {
                  const next = group.groups.find(
                    (item) => item.id !== group.currentGroupId
                  )
                  group.switchGroup(next?.id ?? null)
                  group.refresh()
                }}
              />
            )}
          </div>
        }
      />
      {auth.error && <LoadError message={auth.error} retry={auth.refresh} />}
      <CareGroupMembers
        key={group.currentGroup.id}
        groupId={group.currentGroup.id}
        isOwner={isOwner}
      />
    </div>
  )
}
