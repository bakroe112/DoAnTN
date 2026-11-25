import { Fragment } from "react"
import ReactMarkdown from "react-markdown"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import type { ChatTurn } from "@/lib/chat"
import {
  ConversationLog,
  ConversationMessage,
} from "@/src/components/messages/Conversation"

export type DisplayTurn = ChatTurn & { id: string; createdAt: string }

export function ChatMessages({
  turns,
  pending,
}: {
  turns: DisplayTurn[]
  pending: DisplayTurn | null
}) {
  const last = pending ?? turns.at(-1)
  const visible = pending ? [...turns, pending] : turns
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
      {visible.map((turn) => (
        <Fragment key={turn.id}>
          <ConversationMessage mine dateTime={turn.createdAt}>
            <p>{turn.question}</p>
          </ConversationMessage>
          <ConversationMessage
            mine={false}
            author="Unity"
            dateTime={turn === pending ? undefined : turn.createdAt}
            avatar={
              <Avatar size="sm" className="size-7">
                <AvatarImage
                  src="/images/avatar/AI_avatar.png"
                  alt="Unity"
                  className="border-[1.5px] border-teal-900 bg-teal-600"
                />
              </Avatar>
            }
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
      ))}
    </ConversationLog>
  )
}
