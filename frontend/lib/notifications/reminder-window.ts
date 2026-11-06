export const REMINDER_WINDOW_MS = 300_000

export function isReminderDue(
  scheduledTime: string,
  status: string,
  now: Date
) {
  const elapsed = +now - +new Date(scheduledTime)
  return status === "PENDING" && elapsed >= 0 && elapsed < REMINDER_WINDOW_MS
}

export function reminderDates(now: Date) {
  return [new Date(+now - REMINDER_WINDOW_MS), now]
}

export function reminderUrl(
  groupId?: string | null,
  elderlyId?: string | null
) {
  const query = new URLSearchParams()
  if (groupId) query.set("groupId", groupId)
  if (elderlyId) query.set("elderlyId", elderlyId)
  return `/medications${query.size ? `?${query}` : ""}`
}
