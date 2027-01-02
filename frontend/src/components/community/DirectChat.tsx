"use client"

import { useEffect, useRef, useState } from "react"
import { SentIcon } from "@hugeicons/core-free-icons"
import { useAccountAccess } from "@/lib/hooks/use-account-access"
import {
  useCommunityAction,
  useCommunityRealtime,
} from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import {
  getConversation,
  listDirectMessages,
} from "@/lib/services/community/direct"
import { communityWrite } from "@/lib/services/community/entries"
import { MessageProfileAvatar } from "@/src/components/messages/MessageProfileAvatar"
import { ConversationHeader } from "@/src/components/messages/ConversationHeader"
import styles from "@/src/components/messages/conversation-layout.module.css"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { IconButton } from "@/src/components/ui/icon-button"
import { Textarea } from "@/src/components/ui/textarea"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { ActionError, Pagination } from "./CommunityShared"
import { ChatInvitation } from "./ChatInvitation"
import { CarePeerActions } from "./CarePeerActions"
import { DirectMessageList } from "./DirectMessageList"

export function DirectChat({
  id,
  userId,
  onInboxRefresh,
}: {
  id: string
  userId: string
  onInboxRefresh: () => void
}) {
  const [page, setPage] = useState(0)
  const [body, setBody] = useState("")
  const composer = useRef<HTMLTextAreaElement>(null)
  const { role } = useAccountAccess()
  const action = useCommunityAction()
  const conversation = useResource(
    id,
    getConversation,
    "Không tìm thấy cuộc trò chuyện"
  )
  const messages = useResource(
    conversation.data ? JSON.stringify([id, page]) : null,
    listDirectMessages,
    "Không thể tải tin nhắn"
  )
  const connected = useCommunityRealtime(
    "direct_messages",
    `conversation_id=eq.${id}`,
    messages.refresh
  )
  const lastMessage = messages.data?.at(-1)?.id
  const ready = Boolean(conversation.data)
  useEffect(() => {
    if (!ready || page !== 0 || messages.loading) return
    const read = () => {
      if (document.visibilityState === "visible")
        void communityWrite("read_chat", { id })
          .then(onInboxRefresh)
          .catch(() => {})
    }
    read()
    document.addEventListener("visibilitychange", read)
    return () => document.removeEventListener("visibilitychange", read)
  }, [id, lastMessage, page, ready, messages.loading, onInboxRefresh])

  if (conversation.loading) return <LoadingState className="p-4" />
  if (conversation.error)
    return (
      <LoadError message={conversation.error} retry={conversation.refresh} />
    )
  if (!conversation.data) return null

  const { owner_id, owner_name, caregiver_name, caregiver_id, is_care_pair } = conversation.data
  const own = owner_id === userId
  const peer = (own ? caregiver_name : owner_name).trim() || "Thành viên"

  function showLatestMessages() {
    setPage(0)
    messages.refresh()
    onInboxRefresh()
  }

  return (
    <section className={styles.thread} aria-label={`Hội thoại với ${peer}`}>
      <ConversationHeader
        title={peer}
        leading={<MessageProfileAvatar
          name={peer} kind="direct_conversation" id={id} avatarClassName="size-12 text-sm" composer={composer}
        />}
        actions={<CarePeerActions peer={own ? caregiver_id : owner_id} />}
      />
      {own && role === "owner" && is_care_pair !== false && (
        <div className="mt-2">
          <ChatInvitation
            conversationId={id}
            userId={userId}
            onSent={showLatestMessages}
          />
        </div>
      )}
      {!connected && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-muted-foreground">
          <p role="status">Đang kết nối cập nhật trực tiếp...</p>
          <Button variant="ghost" size="sm" onClick={messages.refresh}>
            Tải lại
          </Button>
        </div>
      )}
      {(page > 0 || messages.data?.length === 30) && (
        <div className="mt-2">
          <Pagination
            page={page}
            hasNext={messages.data?.length === 30}
            onChange={setPage}
          />
        </div>
      )}
      {messages.loading ? (
        <LoadingState className="flex-1 p-4" />
      ) : messages.error ? (
        <LoadError
          className="m-4 mb-auto"
          message={messages.error}
          retry={messages.refresh}
        />
      ) : (
        <DirectMessageList
          messages={messages.data ?? []}
          userId={userId}
          peer={peer}
          conversationId={id}
          composer={composer}
          page={page}
        />
      )}
      {messages.refreshError && (
        <LoadError
          className="m-4"
          message={messages.refreshError}
          retry={messages.refresh}
        />
      )}
      <form
        className="space-y-2 rounded-card border bg-card/80 p-3 sm:px-4"
        onSubmit={async (event) => {
          event.preventDefault()
          if (!body.trim() || action.busy) return
          if (
            await action.run(() => communityWrite("send_message", { id, body }))
          ) {
            setBody("")
            showLatestMessages()
          }
        }}
      >
        <FormField label="Tin nhắn của bạn">
          <Textarea
            ref={composer}
            required
            maxLength={2000}
            rows={2}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key !== "Enter" ||
                event.shiftKey ||
                event.nativeEvent.isComposing ||
                event.nativeEvent.keyCode === 229
              )
                return
              event.preventDefault()
              if (!event.repeat && body.trim() && !action.busy)
                event.currentTarget.form?.requestSubmit()
            }}
            placeholder="Nhập tin nhắn riêng..."
            className="max-h-32 min-h-14 resize-y bg-card"
          />
        </FormField>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{body.length}/2000</p>
          <IconButton
            type="submit"
            disabled={action.busy || !body.trim()}
            icon={SentIcon}
            label="Gửi tin nhắn"
          />
        </div>
        <ActionError error={action.error} />
      </form>
    </section>
  )
}
