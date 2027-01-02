import { Fragment, type RefObject } from "react"
import Link from "next/link"
import type { DirectMessage } from "@/lib/types/community"
import {
  ConversationLog,
  ConversationMessage,
} from "@/src/components/messages/Conversation"
import { ConversationAvatar } from "@/src/components/messages/ConversationAvatar"
import { ConversationTimeMarker } from "@/src/components/messages/ConversationTimeMarker"
import { startsConversationTimeGroup } from "@/src/components/messages/conversation-time"
import { MessageProfileAvatar } from "@/src/components/messages/MessageProfileAvatar"

export function DirectMessageList({
  messages,
  userId,
  peer,
  conversationId,
  composer,
  page,
}: {
  messages: DirectMessage[]
  userId: string
  peer: string
  conversationId: string
  composer: RefObject<HTMLTextAreaElement | null>
  page: number
}) {
  const now = new Date()
  return (
    <ConversationLog
      label="Hội thoại tin nhắn riêng"
      scrollKey={`${page}:${messages.at(-1)?.id ?? ""}`}
      scrollPosition={page === 0 ? "end" : "start"}
      empty={messages.length ? undefined : "Chưa có tin nhắn trong trang này."}
    >
      {messages.map((message, index) => {
        const mine = message.sender_id === userId
        const startsGroup = startsConversationTimeGroup(
          message.created_at,
          messages[index - 1]?.created_at
        )
        return (
          <Fragment key={message.id}>
            {startsGroup && (
              <ConversationTimeMarker dateTime={message.created_at} now={now} />
            )}
            <ConversationMessage
              mine={mine}
              author={peer}
              dateTime={message.created_at}
              avatar={mine ? <ConversationAvatar name="Bạn" /> : (
                <MessageProfileAvatar name={peer} kind="direct_conversation" id={conversationId} composer={composer} />
              )}
              followsPrevious={
                !startsGroup &&
                messages[index - 1]?.sender_id === message.sender_id
              }
            >
              <p>{message.body}</p>
              {message.entry_id && (
                <Link
                  className="block underline"
                  href={`/community/${message.entry_id}`}
                >
                  Xem bài / hồ sơ đang trao đổi
                </Link>
              )}
              {message.invitation_token && (
                <Link
                  className="block underline"
                  href={`/invitation/${message.invitation_token}`}
                >
                  Xem và chấp nhận lời mời
                </Link>
              )}
            </ConversationMessage>
          </Fragment>
        )
      })}
    </ConversationLog>
  )
}
