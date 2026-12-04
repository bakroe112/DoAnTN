"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/src/components/ui/resource-state"
import { CONVERSATION_TIME_ZONE } from "./conversation-time"

export function ConversationLog({
  label,
  scrollKey,
  empty,
  scrollPosition = "end",
  children,
}: {
  label: string
  scrollKey?: string
  empty?: string
  scrollPosition?: "start" | "end"
  children: ReactNode
}) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (list.current)
      list.current.scrollTop =
        scrollPosition === "end" ? list.current.scrollHeight : 0
  }, [scrollKey, scrollPosition])

  return (
    <div
      ref={list}
      role="log"
      aria-label={label}
      aria-live="polite"
      tabIndex={0}
      className="my-2 min-h-52 flex-[1_1_0] overflow-y-auto overscroll-contain scroll-auto px-3 py-4 sm:px-4"
    >
      {empty && <EmptyState description={empty} />}
      {children}
    </div>
  )
}

export function ConversationMessage({
  mine,
  dateTime,
  author,
  avatar,
  followsPrevious = false,
  continuesNext = false,
  children,
}: {
  mine: boolean
  dateTime?: string
  author?: string
  avatar?: ReactNode
  followsPrevious?: boolean
  continuesNext?: boolean
  children: ReactNode
}) {
  const sentAt = dateTime ? new Date(dateTime) : null
  const fullTime = sentAt?.toLocaleString("vi-VN", {
    timeZone: CONVERSATION_TIME_ZONE,
  })
  const clock = sentAt?.toLocaleTimeString("vi-VN", {
    timeZone: CONVERSATION_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <article
      className={cn(
        "flex items-end gap-2 first:mt-0",
        followsPrevious ? "mt-0.5" : "mt-3",
        mine ? "justify-end" : "justify-start"
      )}
    >
      {avatar &&
        (followsPrevious ? (
          <span
            aria-hidden="true"
            className={cn("w-8 shrink-0", mine && "order-last")}
          />
        ) : (
          <span
            className={cn(
              "flex size-8 shrink-0 self-start",
              mine && "order-last"
            )}
          >
            {avatar}
          </span>
        ))}
      <div
        className={cn(
          "flex max-w-[80%] min-w-0 flex-col sm:max-w-[70%]",
          mine ? "items-end" : "items-start"
        )}
      >
        {mine && <span className="sr-only">Bạn</span>}
        {!mine && !followsPrevious && author && (
          <p className="text-meta px-3 pb-1 font-medium wrap-anywhere text-muted-foreground">
            {author}
          </p>
        )}
        <div
          title={fullTime}
          className={cn(
            "max-w-full space-y-2 rounded-[20px] px-3 py-2 text-[15px] leading-5 [overflow-wrap:anywhere] whitespace-pre-wrap",
            mine
              ? "bg-foreground text-background"
              : "border bg-card text-card-foreground",
            mine ? "rounded-tr-md" : "rounded-tl-md",
            continuesNext && (mine ? "rounded-br-md" : "rounded-bl-md")
          )}
        >
          {children}
          {sentAt && (
            <time
              dateTime={dateTime}
              className={cn(
                "block text-xs tabular-nums",
                mine ? "text-background/80" : "text-muted-foreground"
              )}
            >
              {clock}
            </time>
          )}
        </div>
      </div>
    </article>
  )
}
