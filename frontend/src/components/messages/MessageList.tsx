"use client"

import type { GroupMessage } from "@/lib/types/group-message"
import { ConversationLog, ConversationMessage } from "./Conversation"
import { MessageAttachment } from "./MessageAttachment"

function sameMessageRun(first?: GroupMessage, second?: GroupMessage) {
  if (!first?.sender_id || first.sender_id !== second?.sender_id) return false
  const gap = Date.parse(second.created_at) - Date.parse(first.created_at)
  return gap >= 0 && gap < 5 * 60 * 1000
}

export function MessageList({
  messages,
  userId,
}: {
  messages: GroupMessage[]
  userId: string
}) {
  return (
    <ConversationLog
      label="Tin nhắn nhóm"
      scrollKey={messages.at(-1)?.id}
      empty={
        messages.length
          ? undefined
          : "Chưa có tin nhắn. Hãy gửi lời nhắn đầu tiên cho nhóm."
      }
    >
      {messages.map((message, index) => {
        const initials = message.sender_name
          .trim()
          .split(/\s+/)
          .slice(-2)
          .map((part) => Array.from(part)[0])
          .join("")
          .toLocaleUpperCase("vi-VN")

        return (
          <ConversationMessage
            key={message.id}
            mine={message.sender_id === userId}
            dateTime={message.created_at}
            author={message.sender_name}
            followsPrevious={sameMessageRun(messages[index - 1], message)}
            continuesNext={sameMessageRun(message, messages[index + 1])}
            avatar={
              <span
                aria-hidden="true"
                className="flex size-7 items-center justify-center rounded-full bg-slate-200 text-[10px] font-medium text-slate-600 dark:bg-zinc-700 dark:text-zinc-200"
              >
                {initials || "TV"}
              </span>
            }
          >
            {message.content && <p>{message.content}</p>}
            {message.file_path && <MessageAttachment message={message} />}
          </ConversationMessage>
        )
      })}
    </ConversationLog>
  )
}
