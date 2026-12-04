import { Fragment } from "react"
import ReactMarkdown from "react-markdown"
import type { ChatTurn } from "@/lib/chat"
import {
  ConversationLog,
  ConversationMessage,
} from "@/src/components/messages/Conversation"
import { ChatAvatar } from "./ChatAvatar"
import { ConversationTimeMarker } from "@/src/components/messages/ConversationTimeMarker"
import { startsConversationTimeGroup } from "@/src/components/messages/conversation-time"

export type DisplayTurn = ChatTurn & {
  id: string
  createdAt: string
  answeredAt?: string
}

export function ChatMessages({
  turns,
  pending,
}: {
  turns: DisplayTurn[]
  pending: DisplayTurn | null
}) {
  const last = pending ?? turns.at(-1)
  const visible = pending ? [...turns, pending] : turns
  const now = new Date()
  return (
    <ConversationLog
      label="Hỏi đáp với Unity"
      scrollKey={last && `${last.id}:${last.answer.length}`}
      empty={
        visible.length
          ? undefined
          : "Hỏi Unity về hồ sơ chăm sóc, thuốc hoặc tin nhắn của nhóm."
      }
    >
      {visible.map((turn, index) => {
        const previous = visible[index - 1]
        const replyAt =
          turn.answeredAt ?? (turn !== pending ? turn.createdAt : undefined)
        return (
          <Fragment key={turn.id}>
            {startsConversationTimeGroup(
              turn.createdAt,
              previous?.answeredAt ?? previous?.createdAt
            ) && <ConversationTimeMarker dateTime={turn.createdAt} now={now} />}
            <ConversationMessage
              mine
              dateTime={turn.createdAt}
              avatar={<ChatAvatar mine />}
            >
              <p>{turn.question}</p>
            </ConversationMessage>
            {replyAt &&
              startsConversationTimeGroup(replyAt, turn.createdAt) && (
                <ConversationTimeMarker dateTime={replyAt} now={now} />
              )}
            <ConversationMessage
              mine={false}
              author="Unity"
              dateTime={replyAt}
              avatar={<ChatAvatar />}
            >
              {turn.answer ? (
                <div className="space-y-2 whitespace-normal [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                  <ReactMarkdown disallowedElements={["img"]}>
                    {turn.answer}
                  </ReactMarkdown>
                </div>
              ) : (
                <span className="text-muted-foreground motion-safe:animate-pulse">
                  Đang trả lời...
                </span>
              )}
            </ConversationMessage>
          </Fragment>
        )
      })}
    </ConversationLog>
  )
}
