export const CONVERSATION_TIME_ZONE = "Asia/Ho_Chi_Minh"
const dayFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: CONVERSATION_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: CONVERSATION_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export function conversationTimeLabel(dateTime: string, now: Date) {
  const day = dayFormat.format(new Date(dateTime))
  const today = dayFormat.format(now)
  const yesterday = dayFormat.format(now.getTime() - 24 * 60 * 60 * 1000)
  const label = day === today ? "Hôm nay" : day === yesterday ? "Hôm qua" : day
  return `${timeFormat.format(new Date(dateTime))} ${label}`
}

export function startsConversationTimeGroup(
  dateTime: string,
  previous?: string
) {
  if (!previous) return true
  const current = new Date(dateTime)
  const last = new Date(previous)
  return (
    current.getTime() - last.getTime() >= 5 * 60 * 1000 ||
    dayFormat.format(current) !== dayFormat.format(last)
  )
}
