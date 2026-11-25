"use client"

import { useEffect, useRef } from "react"
import type { GroupMessage } from "@/lib/types/group-message"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/src/components/ui/resource-state"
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
  const list = useRef<HTMLDivElement>(null)
  const lastId = messages.at(-1)?.id
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [lastId])

  return (
    <div
      ref={list}
      role="log"
      aria-label="Tin nhắn nhóm"
      aria-live="polite"
      className="h-[45dvh] min-h-52 overflow-y-auto overscroll-contain px-3 py-4 sm:h-[50dvh] sm:px-4"
    >
      {!messages.length && (
        <EmptyState description="Chưa có tin nhắn. Hãy gửi lời nhắn đầu tiên cho nhóm." />
      )}
      {messages.map((message, index) => {
        const mine = message.sender_id === userId
        const followsPrevious = sameMessageRun(messages[index - 1], message)
        const continuesNext = sameMessageRun(message, messages[index + 1])
        const sentAt = new Date(message.created_at)
        const fullTime = sentAt.toLocaleString("vi-VN")
        const initials = message.sender_name
          .trim()
          .split(/\s+/)
          .slice(-2)
          .map((part) => Array.from(part)[0])
          .join("")
          .toLocaleUpperCase("vi-VN")
        return (
          <article
            key={message.id}
            className={cn(
              "flex items-end gap-2 first:mt-0",
              followsPrevious ? "mt-0.5" : "mt-3",
              mine ? "justify-end" : "justify-start"
            )}
          >
            {!mine &&
              (continuesNext ? (
                <span aria-hidden="true" className="w-7 shrink-0" />
              ) : (
                <span
                  aria-hidden="true"
                  className="mb-5 flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-medium text-slate-600 dark:bg-zinc-700 dark:text-zinc-200"
                >
                  {initials || "TV"}
                </span>
              ))}
            <div
              className={cn(
                "flex max-w-[80%] min-w-0 flex-col sm:max-w-[70%]",
                mine ? "items-end" : "items-start"
              )}
            >
              {mine && <span className="sr-only">Bạn</span>}
              {!mine && !followsPrevious && (
                <p className="px-3 pb-1 text-[11px] break-words text-muted-foreground">
                  {message.sender_name}
                </p>
              )}
              <div
                title={fullTime}
                className={cn(
                  "max-w-full space-y-2 rounded-[20px] px-3 py-2 text-[15px] leading-5 [overflow-wrap:anywhere] whitespace-pre-wrap",
                  mine
                    ? "bg-primary text-primary-foreground"
                    : "bg-[#f0f0f0] text-[#050505] dark:bg-[#303030] dark:text-[#f5f5f5]",
                  followsPrevious && (mine ? "rounded-tr-md" : "rounded-tl-md"),
                  continuesNext && (mine ? "rounded-br-md" : "rounded-bl-md")
                )}
              >
                {message.content && <p>{message.content}</p>}
                {message.file_path && <MessageAttachment message={message} />}
              </div>
              {!continuesNext && (
                <time
                  dateTime={message.created_at}
                  title={fullTime}
                  className="mt-1 px-3 text-[10px] leading-4 text-muted-foreground"
                >
                  {sentAt.toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}{" "}
                  {sentAt.toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
