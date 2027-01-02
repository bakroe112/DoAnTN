"use client"

import { useRouter } from "next/navigation"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCommunity, useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listAdminThreads } from "@/lib/services/community/admin-messages"
import { AdminContactThread, AdminConversationList } from "./AdminContactMessages"
import { Pagination } from "@/src/components/community/CommunityShared"
import { useState } from "react"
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
  adminConversationId,
}: {
  userId: string
  direct: boolean
  conversationId?: string
  adminConversationId?: string
}) {
  const router = useRouter()
  const group = useCareGroup()
  const inbox = useDirectInbox(userId)
  const [adminPage, setAdminPage] = useState(0)
  const adminInbox = useResource(JSON.stringify([adminPage, null]), listAdminThreads, "Không thể tải tin nhắn quản trị.")
  useCommunityRealtime("admin_message_threads", "recipient_id=eq." + userId, adminInbox.refresh)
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
            selectedId={direct || adminConversationId ? undefined : currentGroup?.id}
            onSelect={(id) => {
              group.switchGroup(id)
              if (direct || adminConversationId) router.push("/messages")
            }}
          />
        )}
        <hr className="border-border" />
        <DirectInbox
          userId={userId}
          selectedId={conversationId}
          resource={inbox}
        />
        <AdminConversationList admin={false} threads={adminInbox} selected={adminConversationId} />
        {(adminPage > 0 || adminInbox.data?.length === 20) &&
          <Pagination page={adminPage} hasNext={adminInbox.data?.length === 20} onChange={setAdminPage} />}
      </aside>
      <div className="min-w-0 space-y-3">
        {adminConversationId ? (
          <AdminContactThread key={adminConversationId} id={adminConversationId} userId={userId} onRead={adminInbox.refresh} />
        ) : direct ? (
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
                  : "Chọn avatar trong tin nhắn nhóm rồi bấm Nhắn tin, hoặc chọn Nhắn tin trao đổi trên bài đăng cộng đồng."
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
  adminConversationId,
}: {
  direct?: boolean
  conversationId?: string
  adminConversationId?: string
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
            adminConversationId={adminConversationId}
          />
        )}
      </CommunityGate>
    </div>
  )
}
