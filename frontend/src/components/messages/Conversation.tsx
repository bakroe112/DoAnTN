"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/src/components/ui/resource-state"

export function ConversationLog({
  label,
  scrollKey,
  empty,
  children,
}: {
  label: string
  scrollKey?: string
  empty?: string
  children: ReactNode
}) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [scrollKey])

  return (
    <div
      ref={list}
      role="log"
      aria-label={label}
      aria-live="polite"
      tabIndex={0}
      className="h-[45dvh] min-h-52 overflow-y-auto overscroll-contain scroll-auto bg-surface-secondary/50 px-3 py-4 sm:h-[52dvh] sm:px-6"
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
  const fullTime = sentAt?.toLocaleString("vi-VN")

  return (
    <article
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
          <span className={cn("flex size-7 shrink-0", sentAt && "mb-5")}>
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
          <p className="px-3 pb-1 text-meta font-medium wrap-anywhere text-muted-foreground">
            {author}
          </p>
        )}
        <div
          title={fullTime}
          className={cn(
            "max-w-full space-y-2 rounded-[20px] px-3 py-2 text-[15px] leading-5 [overflow-wrap:anywhere] whitespace-pre-wrap",
            mine
              ? "bg-brand-ink text-card"
              : "border bg-card text-card-foreground",
            followsPrevious && (mine ? "rounded-tr-md" : "rounded-tl-md"),
            continuesNext && (mine ? "rounded-br-md" : "rounded-bl-md")
          )}
        >
          {children}
        </div>
        {sentAt && !continuesNext && (
          <time
            dateTime={dateTime}
            title={fullTime}
            className="mt-1 px-3 text-meta text-muted-foreground tabular-nums"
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
}
