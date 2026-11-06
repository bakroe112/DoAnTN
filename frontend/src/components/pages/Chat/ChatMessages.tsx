"use client"

import type { RefObject } from "react"
import ReactMarkdown from "react-markdown"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import type { ChatMessage } from "./page"

export function ChatMessages({
  messages,
  loading,
  bottomRef,
}: {
  messages: ChatMessage[]
  loading: boolean
  bottomRef: RefObject<HTMLDivElement | null>
}) {
  const { displayName, avatarUrl } = useCurrentProfile()
  return (
    <div className="m-4 flex-1 overflow-y-auto">
      <div className="mx-auto flex flex-col gap-4 p-4">
        {messages.map((message, index) => {
          const isUser = message.role === "user"
          return (
            <Message key={index} align={isUser ? "end" : "start"}>
              <MessageAvatar>
                {isUser ? (
                  <ProfileAvatar name={displayName} src={avatarUrl} />
                ) : (
                  <Avatar>
                    <AvatarImage
                      src="/images/avatar/AI_avatar.png"
                      alt="Unity"
                      className="border-[1.5px] border-teal-900 bg-teal-600"
                    />
                  </Avatar>
                )}
              </MessageAvatar>
              <MessageContent>
                <Bubble variant={isUser ? "default" : "muted"}>
                  <BubbleContent>
                    {message.text ? (
                      isUser ? (
                        message.text
                      ) : (
                        <ReactMarkdown>{message.text}</ReactMarkdown>
                      )
                    ) : loading && index === messages.length - 1 ? (
                      <span className="animate-pulse text-muted-foreground">
                        Đang trả lời...
                      </span>
                    ) : null}
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          )
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
