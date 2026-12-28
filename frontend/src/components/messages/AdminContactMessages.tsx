"use client"

import { useEffect, useRef, useState } from "react"
import { SentIcon } from "@hugeicons/core-free-icons"
import { useCommunityAction, useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { displayTime } from "@/lib/community/constants"
import { listAdminMessages, listAdminThreads, readAdminMessage, sendAdminMessage, type AdminThread } from "@/lib/services/community/admin-messages"
import { Badge } from "@/src/components/ui/badge"
import { IconButton } from "@/src/components/ui/icon-button"
import { ButtonLink } from "@/src/components/ui/button-link"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { ActionError, Pagination } from "../community/CommunityShared"
import { ConversationAvatar } from "./ConversationAvatar"
import { ConversationHeader } from "./ConversationHeader"
import styles from "./conversation-layout.module.css"

export function AdminConversationList({ admin, selected, threads }: {
  admin: boolean; selected?: string; threads: ReturnType<typeof useResource<AdminThread[]>>
}) {
  if (threads.loading) return <LoadingState />
  if (threads.error) return <LoadError message={threads.error} retry={threads.refresh} />
  if (!threads.data?.length) return admin ? <EmptyState description="Chưa có hội thoại quản trị." /> : null
  const title = admin ? "Hội thoại" : "Tin nhắn quản trị"
  return <section aria-label={title} className="min-w-0">
    <h2 className="px-1 pb-2 text-meta font-semibold text-muted-foreground">{title}</h2>
    <ul className={styles.adminConversations}>
      {threads.data.map((thread) => <li key={thread.id}>
        <ButtonLink href={(admin ? "/admin/messages/" : "/messages/admin/") + thread.id}
          aria-current={selected === thread.id ? "page" : undefined} variant="outline"
          className={`${styles.group} h-auto min-h-14 w-full justify-start gap-3 px-3 py-2.5 text-left whitespace-normal active:bg-input/70 motion-reduce:transition-none`}>
          <ConversationAvatar name={thread.title} />
          <span className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
            <span className="block font-semibold">{thread.title}</span>
            <time className="block text-xs text-muted-foreground tabular-nums" dateTime={thread.updated_at}>
              {displayTime(thread.updated_at)}
            </time>
            {thread.unread > 0 && <Badge variant="secondary" className="mt-1">{thread.unread} chưa đọc</Badge>}
          </span>
        </ButtonLink>
      </li>)}
    </ul>
    {threads.refreshError && <LoadError message={threads.refreshError} retry={threads.refresh} />}
  </section>
}

export function AdminMessageForm({ destination, onSent }: {
  destination: { thread: string } | { recipient: string }; onSent: (id: string) => void
}) {
  const [content, setContent] = useState("")
  const attempt = useRef<string | null>(null)
  const action = useCommunityAction()
  return <form className="space-y-2" onSubmit={(event) => {
    event.preventDefault()
    void action.run(async () => {
      const messageId = attempt.current ?? crypto.randomUUID()
      attempt.current = messageId
      const id = await sendAdminMessage(messageId, content, destination)
      attempt.current = null
      setContent("")
      onSent(id)
    })
  }}>
    <div className="flex items-end gap-2">
      <FormField label="Nội dung tin nhắn" className="flex-1">
        <Textarea value={content} maxLength={2000} required disabled={action.busy} rows={3}
          onChange={(event) => { attempt.current = null; setContent(event.target.value) }} />
      </FormField>
      <IconButton
        type="submit"
        icon={SentIcon}
        label="Gửi tin nhắn"
        busyLabel={action.busy ? "Đang gửi tin nhắn" : undefined}
        disabled={action.busy || !content.trim()}
        size="icon-lg"
        className="rounded-full"
      />
    </div>
    <ActionError error={action.error} />
  </form>
}

export function AdminContactThread({ id, userId, onRead }: { id: string; userId: string; onRead: () => void }) {
  const [page, setPage] = useState(0)
  const [readError, setReadError] = useState(false)
  const [retryRead, setRetryRead] = useState(0)
  const info = useResource(JSON.stringify([0, id]), listAdminThreads, "Không thể tải hội thoại.")
  const thread = info.data?.[0]
  const messages = useResource(thread ? JSON.stringify([id, page]) : null, listAdminMessages, "Không thể tải tin nhắn.")
  useCommunityRealtime("admin_messages", "thread_id=eq." + id, messages.refresh)
  useCommunityRealtime("admin_message_threads", "id=eq." + id, info.refresh)
  const last = messages.data?.at(-1)?.id
  const loaded = !messages.loading
  useEffect(() => {
    if (page !== 0 || !last || !loaded) return
    let active = true
    const read = () => {
      if (document.visibilityState !== "visible") return
      void readAdminMessage(id, last).then(() => {
        if (active) { setReadError(false); onRead() }
      }).catch(() => { if (active) setReadError(true) })
    }
    read()
    document.addEventListener("visibilitychange", read)
    return () => { active = false; document.removeEventListener("visibilitychange", read) }
  }, [id, last, loaded, onRead, page, retryRead])
  if (info.loading) return <LoadingState />
  if (info.error) return <LoadError message={info.error} retry={info.refresh} />
  if (!thread) return <EmptyState description="Hội thoại không tồn tại hoặc bạn không có quyền xem." />
  return <section className={styles.thread} aria-label={"Hội thoại với " + thread.title}>
    <ConversationHeader title={thread.title} leading={<ConversationAvatar name={thread.title} />} />
    <div className="space-y-3 p-4">
      {messages.loading ? <LoadingState /> : messages.error
        ? <LoadError message={messages.error} retry={messages.refresh} />
        : <ol className="space-y-3" aria-label="Nội dung hội thoại">
          {messages.data?.map((message) => <li key={message.id}
            className={"max-w-[85%] rounded-xl px-3 py-2 text-sm " + (message.sender_id === userId
              ? "ml-auto bg-brand-soft text-brand-ink" : "bg-surface-secondary")}>
            <p className="text-xs font-semibold">{message.sender_id === userId ? "Bạn" : thread.title}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{message.body}</p>
            <time className="text-xs" dateTime={message.created_at}>{displayTime(message.created_at)}</time>
          </li>)}
        </ol>}
      {(page > 0 || messages.data?.length === 30) && <Pagination page={page} hasNext={messages.data?.length === 30} onChange={setPage} />}
      {messages.refreshError && <LoadError message={messages.refreshError} retry={messages.refresh} />}
      {readError && <LoadError message="Không thể đánh dấu là đã đọc." retry={() => setRetryRead((value) => value + 1)} />}
      {thread.can_reply
        ? <AdminMessageForm destination={{ thread: id }} onSent={() => { setPage(0); messages.refresh(); onRead() }} />
        : <p className="text-sm text-muted-foreground">Hội thoại hiện chỉ mở để xem lại.</p>}
    </div>
  </section>
}
