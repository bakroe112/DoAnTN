"use client"

import { useState } from "react"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { ChatWorkspace, type ChatConversation } from "./ChatWorkspace"

const EMPTY_CONVERSATION: ChatConversation = { turns: [] }

function GroupChat() {
  const group = useCareGroup()
  const [conversations, setConversations] = useState<
    Record<string, ChatConversation>
  >({})

  if (group.loading) return <PageLoading />
  if (group.error)
    return <LoadError message={group.error} retry={group.refresh} />
  if (!group.currentGroup) return <NoGroups />
  const groupId = group.currentGroup.id

  return (
    <>
      <GroupSelector
        groups={group.groups}
        value={groupId}
        onChange={group.switchGroup}
        showSingle
      />
      {group.refreshError && (
        <LoadError message={group.refreshError} retry={group.refresh} />
      )}
      <ChatWorkspace
        key={groupId}
        groupId={groupId}
        conversation={conversations[groupId] ?? EMPTY_CONVERSATION}
        onConversationChange={(conversation) => {
          setConversations((previous) => ({
            ...previous,
            [groupId]: conversation,
          }))
        }}
        onAccessChanged={group.refresh}
      />
    </>
  )
}

export default function ChatContainerPage() {
  const auth = useCurrentUser()
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6">
      <PageHeader
        title="Chatbot"
        description="Hỏi Unity về thông tin trong nhóm chăm sóc."
      />
      {auth.loading ? (
        <PageLoading />
      ) : auth.error ? (
        <LoadError message={auth.error} retry={auth.refresh} />
      ) : auth.user ? (
        <GroupChat key={auth.user.id} />
      ) : (
        <EmptyState description="Vui lòng đăng nhập để dùng chatbot." />
      )}
    </div>
  )
}
