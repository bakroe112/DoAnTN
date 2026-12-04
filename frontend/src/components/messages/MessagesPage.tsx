"use client"

import { useRouter } from "next/navigation"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCommunity } from "@/lib/hooks/use-community"
import { NoGroups } from "@/src/components/care-group/GroupState"
import { CommunityGate } from "@/src/components/community/CommunityShared"
import { DirectChat } from "@/src/components/community/DirectChat"
import {
  DirectInbox,
  useDirectInbox,
} from "@/src/components/community/DirectInbox"
import stageStyles from "@/src/components/shared/workspace-stage.module.css"
import {
  EmptyState,
  LoadError,
  LoadingState,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { CareGroupConversationList } from "./CareGroupConversationList"
import { MessagesWorkspace } from "./MessagesWorkspace"
import styles from "./conversation-layout.module.css"

function MessageCenter({
  userId,
  direct,
  conversationId,
}: {
  userId: string
  direct: boolean
  conversationId?: string
}) {
  const router = useRouter()
  const group = useCareGroup()
  const inbox = useDirectInbox(userId)
  const currentGroup = group.currentGroup

  return (
    <div className={styles.layout}>
      <aside
        aria-label="Danh sách hội thoại"
        className={`${styles.splitSidebar} min-w-0 space-y-3`}
      >
        {group.loading || group.error ? (
          <section aria-label="Tin nhắn nhóm">
            <h2 className="text-meta px-1 pb-2 font-semibold text-muted-foreground">
              Tin nhắn nhóm
            </h2>
            {group.error ? (
              <LoadError message={group.error} retry={group.refresh} />
            ) : (
              <LoadingState className="px-1" />
            )}
          </section>
        ) : (
          <CareGroupConversationList
            title="Tin nhắn nhóm"
            groups={group.groups}
            selectedId={direct ? undefined : currentGroup?.id}
            onSelect={(id) => {
              group.switchGroup(id)
              if (direct) router.push("/messages")
            }}
          />
        )}
        <hr className="border-border" />
        <DirectInbox
          userId={userId}
          selectedId={conversationId}
          resource={inbox}
        />
      </aside>
      <div className="min-w-0 space-y-3">
        {direct ? (
          conversationId ? (
            <DirectChat
              key={conversationId}
              id={conversationId}
              userId={userId}
              onInboxRefresh={inbox.refresh}
            />
          ) : inbox.loading ? (
            <PageLoading />
          ) : !inbox.error ? (
            <EmptyState
              description={
                inbox.data?.length
                  ? "Chọn một cuộc trò chuyện trong mục Tin nhắn riêng."
                  : "Mở bài nhu cầu hoặc hồ sơ người chăm sóc rồi chọn Nhắn tin trao đổi."
              }
            />
          ) : null
        ) : group.loading ? (
          <PageLoading />
        ) : currentGroup ? (
          <>
            {group.refreshError && (
              <LoadError message={group.refreshError} retry={group.refresh} />
            )}
            <MessagesWorkspace
              key={currentGroup.id}
              groupId={currentGroup.id}
              groupName={currentGroup.name}
              userId={userId}
            />
          </>
        ) : !group.error ? (
          <NoGroups />
        ) : null}
      </div>
    </div>
  )
}

export default function MessagesPage({
  direct = false,
  conversationId,
}: {
  direct?: boolean
  conversationId?: string
}) {
  const account = useCommunity()
  return (
    <div className={stageStyles.stage}>
      <header className={stageStyles.top}>
        <h1 className={stageStyles.topTitle}>Tin nhắn</h1>
      </header>
      <CommunityGate account={account}>
        {account.user && (
          <MessageCenter
            key={account.user.id}
            userId={account.user.id}
            direct={direct}
            conversationId={conversationId}
          />
        )}
      </CommunityGate>
    </div>
  )
}
