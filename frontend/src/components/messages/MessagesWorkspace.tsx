"use client"

import { useGroupMessages } from "@/lib/hooks/use-group-messages"
import { Button } from "@/src/components/ui/button"
import { UserGroupIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { ConversationHeader } from "./ConversationHeader"
import { MessageComposer } from "./MessageComposer"
import { MessageList } from "./MessageList"
import styles from "./conversation-layout.module.css"

export function MessagesWorkspace({
  groupId,
  groupName,
  userId,
}: {
  groupId: string
  groupName: string
  userId: string
}) {
  const messages = useGroupMessages(userId, groupId)
  return (
    <section
      className={styles.thread}
      aria-label={`Hội thoại nhóm ${groupName}`}
    >
      <ConversationHeader
        title={groupName}
        description="Tin nhắn nhóm"
        leading={
          <span className="grid size-12 shrink-0 place-items-center rounded-full border bg-surface-secondary text-brand-ink">
            <HugeiconsIcon
              icon={UserGroupIcon}
              aria-hidden
              className="size-5"
            />
          </span>
        }
      />
      {!messages.connected && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-muted-foreground">
          <p role="status">Đang kết nối tin nhắn trực tiếp...</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={messages.reconnect}
          >
            Kết nối lại
          </Button>
        </div>
      )}
      {messages.loading ? (
        <LoadingState className="flex-1 p-4">Đang tải tin nhắn...</LoadingState>
      ) : messages.error ? (
        <LoadError
          className="m-4 mb-auto"
          message={messages.error}
          retry={messages.refresh}
        />
      ) : (
        <MessageList messages={messages.data ?? []} userId={userId} />
      )}
      {messages.refreshError && (
        <LoadError
          className="m-4"
          message={messages.refreshError}
          retry={messages.refresh}
        />
      )}
      <MessageComposer
        userId={userId}
        groupId={groupId}
        onSent={messages.refresh}
      />
    </section>
  )
}
