import { conversationTimeLabel } from "./conversation-time"

export function ConversationTimeMarker({
  dateTime,
  now,
}: {
  dateTime: string
  now: Date
}) {
  return (
    <div className="mt-4 flex justify-center first:mt-0">
      <time
        dateTime={dateTime}
        className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums"
      >
        {conversationTimeLabel(dateTime, now)}
      </time>
    </div>
  )
}
