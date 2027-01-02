"use client"

import { Fragment } from "react"
import type { GroupMessage } from "@/lib/types/group-message"
import { ConversationLog, ConversationMessage } from "./Conversation"
import { ConversationAvatar } from "./ConversationAvatar"
import { ConversationTimeMarker } from "./ConversationTimeMarker"
import { startsConversationTimeGroup } from "./conversation-time"
import { MessageAttachment } from "./MessageAttachment"
import { MessageProfileAvatar } from "./MessageProfileAvatar"

function sameMessageRun(first?: GroupMessage, second?: GroupMessage) {
  if (!first?.sender_id || first.sender_id !== second?.sender_id) return false
  return !startsConversationTimeGroup(second.created_at, first.created_at)
}

export function MessageList({
  messages,
  userId,
}: {
  messages: GroupMessage[]
  userId: string
}) {
  const now = new Date()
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
        const previous = messages[index - 1]
        const mine = message.sender_id === userId
        return (
          <Fragment key={message.id}>
            {startsConversationTimeGroup(
              message.created_at,
              previous?.created_at
            ) && (
              <ConversationTimeMarker dateTime={message.created_at} now={now} />
            )}
            <ConversationMessage
              mine={mine}
              dateTime={message.created_at}
              author={message.sender_name}
              followsPrevious={sameMessageRun(previous, message)}
              continuesNext={sameMessageRun(message, messages[index + 1])}
              avatar={message.sender_id && !mine ? (
                <MessageProfileAvatar name={message.sender_name} kind="group_message" id={message.id} />
              ) : (
                <ConversationAvatar name={message.sender_name} />
              )}
            >
              {message.content && <p>{message.content}</p>}
              {message.file_path && <MessageAttachment message={message} />}
            </ConversationMessage>
          </Fragment>
        )
      })}
    </ConversationLog>
  )
}
