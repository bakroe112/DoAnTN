"use client"

import Link from "next/link"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import { Button } from "@/src/components/ui/button"
import { CreateGroupCard } from "@/src/components/care-group/CreateGroupCard"
import {
  GroupLoading,
  GroupSelector,
  LoadError,
} from "@/src/components/care-group/GroupState"
import { ElderlyCards } from "@/src/components/elderly/ElderlyCards"

export default function DashboardContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const elderly = useElderlyByGroup(group.currentGroupId)
  const isOwner = auth.user?.id === group.currentGroup?.owner_id

  if (group.loading) return <GroupLoading />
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Dashboard</h1>
        {isOwner && (
          <Link href="/elderly">
            <Button variant="outline">Quản lý người cao tuổi</Button>
          </Link>
        )}
      </div>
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
        <GroupLoading />
      ) : elderly.error ? (
        <LoadError message={elderly.error} retry={elderly.refresh} />
      ) : (
        <ElderlyCards profiles={elderly.profiles} />
      )}
      <div className="flex flex-wrap gap-3">
        <Link href="/care-group">
          <Button variant="outline">Quản lý nhóm</Button>
        </Link>
        <Link href="/medications">
          <Button variant="outline">Theo dõi thuốc</Button>
        </Link>
      </div>
    </div>
  )
}
