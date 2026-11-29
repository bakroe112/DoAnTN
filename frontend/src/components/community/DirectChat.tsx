"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useCommunity, useCommunityAction, useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { getConversation, listDirectMessages } from "@/lib/services/community/direct"
import { communityWrite } from "@/lib/services/community/entries"
import { displayTime } from "@/lib/community/constants"
import { PageHeader } from "@/src/components/ui/page-header"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { CommunityGate, ActionError, Pagination } from "./CommunityShared"
import { ChatInvitation } from "./ChatInvitation"
import { MessageNavigation } from "./MessageNavigation"

export function DirectChat({ id }: { id: string }) {
  const account = useCommunity()
  const [page, setPage] = useState(0)
  const [body, setBody] = useState("")
  const action = useCommunityAction()
  const conversation = useResource(
    account.identity?.active ? id : null,
    getConversation,
    "Không tìm thấy cuộc trò chuyện"
  )
  const messages = useResource(
    conversation.data ? JSON.stringify([id, page]) : null,
    listDirectMessages,
    "Không thể tải tin nhắn"
  )
  const connected = useCommunityRealtime("direct_messages", `conversation_id=eq.${id}`, messages.refresh)
  const lastMessage = messages.data?.at(-1)?.id
  useEffect(() => {
    if (!conversation.data || page !== 0) return
    const read = () => {
      if (document.visibilityState === "visible") void communityWrite("read_chat", { id }).catch(() => {})
    }
    read()
    document.addEventListener("visibilitychange", read)
    return () => document.removeEventListener("visibilitychange", read)
  }, [id, lastMessage, page, conversation.data])
  const c = conversation.data
  const own = c?.owner_id === account.user?.id
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-4xl space-y-4">
        <MessageNavigation direct />
        {conversation.loading ? (
          <LoadingState />
        ) : conversation.error ? (
          <LoadError message={conversation.error} retry={conversation.refresh} />
        ) : (
          c && (
            <>
              <PageHeader
                title={own ? c.caregiver_name : c.owner_name}
                description="Chat riêng giữa người nhà và người chăm sóc."
              />
              {own && account.user && (
                <ChatInvitation
                  conversationId={id}
                  userId={account.user.id}
                  onSent={() => {
                    setPage(0)
                    messages.refresh()
                  }}
                />
              )}
              <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="Tin nhắn riêng">
                {!connected && (
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span>Đang kết nối cập nhật trực tiếp...</span>
                    <Button variant="ghost" size="sm" onClick={messages.refresh}>
                      Tải lại
                    </Button>
                  </div>
                )}
                <Pagination page={page} hasNext={messages.data?.length === 30} onChange={setPage} />
                {messages.loading ? (
                  <LoadingState />
                ) : messages.error ? (
                  <LoadError message={messages.error} retry={messages.refresh} />
                ) : (
                  <ol className="space-y-3" aria-live="polite">
                    {messages.data?.map((m) => (
                      <li
                        key={m.id}
                        className={`max-w-[90%] space-y-1 rounded-xl p-3 ${m.sender_id === account.user?.id ? "ml-auto bg-brand-soft" : "bg-surface-secondary"}`}
                      >
                        <p className="text-sm wrap-anywhere whitespace-pre-wrap">{m.body}</p>
                        {m.entry_id && (
                          <Link className="text-sm text-brand-ink underline" href={`/community/${m.entry_id}`}>
                            Xem bài / hồ sơ đang trao đổi
                          </Link>
                        )}
                        {m.invitation_token && (
                          <Link
                            className="block text-sm text-brand-ink underline"
                            href={`/invitation/${m.invitation_token}`}
                          >
                            Xem và chấp nhận lời mời
                          </Link>
                        )}
                        <p className="text-xs text-muted-foreground">{displayTime(m.created_at)}</p>
                      </li>
                    ))}
                  </ol>
                )}
                {messages.refreshError && <LoadError message={messages.refreshError} retry={messages.refresh} />}
                <form
                  className="space-y-2 border-t pt-4"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (await action.run(() => communityWrite("send_message", { id, body }))) {
                      setBody("")
                      setPage(0)
                      messages.refresh()
                    }
                  }}
                >
                  <FormField label="Tin nhắn của bạn">
                    <Textarea
                      required
                      maxLength={2000}
                      rows={3}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                    />
                  </FormField>
                  <ActionError error={action.error} />
                  <Button type="submit" disabled={action.busy || !body.trim()}>
                    Gửi tin nhắn
                  </Button>
                </form>
              </section>
            </>
          )
        )}
      </div>
    </CommunityGate>
  )
}
