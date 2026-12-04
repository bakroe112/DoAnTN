"use client"

import { useState } from "react"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { NoGroups } from "@/src/components/care-group/GroupState"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { ChatWorkspace, type ChatConversation } from "./ChatWorkspace"
import { CareGroupConversationList } from "@/src/components/messages/CareGroupConversationList"
import stageStyles from "@/src/components/shared/workspace-stage.module.css"
import styles from "@/src/components/messages/conversation-layout.module.css"

const EMPTY_CONVERSATION: ChatConversation = { turns: [] }

function GroupChat() {
  const group = useCareGroup()
  const [conversations, setConversations] = useState<
    Record<string, ChatConversation>
  >({})

  if (group.loading)
    return (
      <div className="p-4">
        <PageLoading />
      </div>
    )
  if (group.error)
    return (
      <div className="p-4">
        <LoadError message={group.error} retry={group.refresh} />
      </div>
    )
  if (!group.currentGroup)
    return (
      <div className="p-4">
        <NoGroups />
      </div>
    )
  const { id: groupId, name: groupName } = group.currentGroup

  return (
    <div className={styles.layout}>
      <CareGroupConversationList
        groups={group.groups}
        selectedId={groupId}
        onSelect={group.switchGroup}
      />
      <div className="min-w-0 space-y-3">
        {group.refreshError && (
          <LoadError message={group.refreshError} retry={group.refresh} />
        )}
        <ChatWorkspace
          key={groupId}
          groupId={groupId}
          groupName={groupName}
          conversation={conversations[groupId] ?? EMPTY_CONVERSATION}
          onConversationChange={(conversation) => {
            setConversations((previous) => ({
              ...previous,
              [groupId]: conversation,
            }))
          }}
          onAccessChanged={group.refresh}
        />
      </div>
    </div>
  )
}

export default function ChatContainerPage() {
  const auth = useCurrentUser()
  return (
    <div className={stageStyles.stage}>
      <header className={stageStyles.top}>
        <h1 className={stageStyles.topTitle}>WavesLine</h1>
      </header>
      {auth.user && !auth.loading && !auth.error ? (
        <GroupChat key={auth.user.id} />
      ) : (
        <div className="p-4">
          {auth.loading ? (
            <PageLoading />
          ) : auth.error ? (
            <LoadError message={auth.error} retry={auth.refresh} />
          ) : (
            <EmptyState description="Vui lòng đăng nhập để dùng chatbot." />
          )}
        </div>
      )}
    </div>
  )
}
