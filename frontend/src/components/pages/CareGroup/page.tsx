"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCareGroupDetails } from "@/lib/hooks/use-care-group-details"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { MemberList } from "@/src/components/care-group/MemberList"
import { InviteSection } from "@/src/components/care-group/InviteSection"
import { DeleteGroupDialog } from "@/src/components/care-group/DeleteGroupDialog"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"
import { UserGroupIcon } from "@hugeicons/core-free-icons"
import { IconTile } from "@/src/components/shared/icon-tile"

export default function CareGroupContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const isOwner = Boolean(
    auth.user && auth.user.id === group.currentGroup?.owner_id
  )
  const details = useCareGroupDetails(group.currentGroupId, isOwner)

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
    <div className="workspace space-y-6">
      <PageHeader title="Quản lý nhóm chăm sóc" />
      {auth.error && <LoadError message={auth.error} retry={auth.refresh} />}
      <GroupSelector
        groups={group.groups}
        value={group.currentGroupId}
        onChange={group.switchGroup}
      />
      <Card className="bg-brand-soft p-4 sm:p-5">
        <PageHeader
          as="h2"
          title={group.currentGroup.name}
          leading={<IconTile icon={UserGroupIcon} />}
          description={`Tạo ngày ${new Date(group.currentGroup.created_at).toLocaleDateString("vi-VN")}`}
          actions={
            isOwner && (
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
            )
          }
        />
      </Card>
      <div
        className={
          isOwner
            ? "grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
            : ""
        }
      >
        <section className="min-w-0 space-y-3">
          <PageHeader as="h2" title="Thành viên" />
          {details.loading ? (
            <Skeleton className="h-20" />
          ) : details.membersError ? (
            <LoadError message={details.membersError} retry={details.refresh} />
          ) : (
            <MemberList
              key={group.currentGroup.id}
              members={details.members}
              isOwner={isOwner}
              onRefresh={details.refresh}
            />
          )}
        </section>
        {isOwner && (
          <section className="min-w-0 space-y-3">
            <PageHeader as="h2" title="Mời thành viên" />
            <Card className="p-4">
              <InviteSection
                key={group.currentGroup.id}
                groupId={group.currentGroup.id}
                invitations={details.invitations}
                loading={details.loading}
                loadError={details.invitationsError}
                onRefresh={details.refresh}
              />
            </Card>
          </section>
        )}
      </div>
    </div>
  )
}
