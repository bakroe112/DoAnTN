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
import { MessagesWorkspace } from "./MessagesWorkspace"
import { MessageNavigation } from "../community/MessageNavigation"

export default function MessagesPage() {
  const auth = useCurrentUser()
  const group = useCareGroup()
  return (
    <div className="workspace max-w-5xl space-y-4">
      <MessageNavigation />
      <PageHeader
        title="Tin nhắn nhóm"
        description="Trao đổi với các thành viên trong nhóm chăm sóc."
      />
      {auth.loading || group.loading ? (
        <PageLoading />
      ) : auth.error ? (
        <LoadError message={auth.error} retry={auth.refresh} />
      ) : !auth.user ? (
        <EmptyState description="Vui lòng đăng nhập để xem tin nhắn." />
      ) : group.error ? (
        <LoadError message={group.error} retry={group.refresh} />
      ) : !group.currentGroup ? (
        <NoGroups />
      ) : (
        <>
          <GroupSelector
            groups={group.groups}
            value={group.currentGroupId}
            onChange={group.switchGroup}
            showSingle
          />
          {group.refreshError && (
            <LoadError message={group.refreshError} retry={group.refresh} />
          )}
          <MessagesWorkspace
            key={`${auth.user.id}:${group.currentGroup.id}`}
            groupId={group.currentGroup.id}
            userId={auth.user.id}
          />
        </>
      )}
    </div>
  )
}
