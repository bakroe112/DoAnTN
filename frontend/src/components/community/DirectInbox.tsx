"use client"

import { useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listConversations } from "@/lib/services/community/direct"
import { displayTime } from "@/lib/community/constants"
import { Badge } from "@/src/components/ui/badge"
import { ButtonLink } from "@/src/components/ui/button-link"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { MessageProfileAvatar } from "@/src/components/messages/MessageProfileAvatar"
import styles from "@/src/components/messages/conversation-layout.module.css"

export function useDirectInbox(userId: string) {
  const resource = useResource(
    userId,
    listConversations,
    "Không thể tải cuộc trò chuyện"
  )
  useCommunityRealtime("direct_conversations", undefined, resource.refresh)
  return resource
}

export function DirectInbox({
  userId,
  selectedId,
  resource,
}: {
  userId: string
  selectedId?: string
  resource: ReturnType<typeof useDirectInbox>
}) {
  return (
    <section aria-label="Tin nhắn riêng" className="min-w-0">
      <h2 className="text-meta px-1 pb-2 font-semibold text-muted-foreground">
        Tin nhắn riêng
      </h2>
      {resource.loading ? (
        <LoadingState className="px-1" />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : resource.data?.length ? (
        <ul className={styles.groups}>
          {resource.data.map((conversation) => {
            const name = (
              conversation.owner_id === userId
                ? conversation.caregiver_name
                : conversation.owner_name
            ).trim() || "Thành viên"
            return (
              <li key={conversation.id} className="relative">
                <MessageProfileAvatar
                  name={name} kind="direct_conversation" id={conversation.id}
                  className="absolute top-1/2 left-3 z-10 -translate-y-1/2"
                />
                <ButtonLink
                  href={`/messages/direct/${conversation.id}`}
                  aria-current={
                    selectedId === conversation.id ? "page" : undefined
                  }
                  variant="outline"
                  className={`${styles.group} py-2 pl-13`}
                >
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <span className="block">{name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {displayTime(conversation.updated_at)}
                    </span>
                    {conversation.unread_count > 0 && (
                      <Badge variant="secondary" className="mt-1">
                        {conversation.unread_count} chưa đọc
                      </Badge>
                    )}
                  </span>
                </ButtonLink>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="px-1 text-sm text-muted-foreground">
          Chưa có cuộc trò chuyện.
        </p>
      )}
      {resource.refreshError && (
        <LoadError message={resource.refreshError} retry={resource.refresh} />
      )}
    </section>
  )
}
