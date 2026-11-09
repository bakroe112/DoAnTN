"use client"

import { useEffect, useState } from "react"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useReminderSound } from "@/lib/hooks/use-reminder-sound"
import {
  loadReminders,
  type ReminderGroup,
} from "@/lib/notifications/reminders"
import { syncPush } from "@/lib/notifications/push"
import { isReminderDue } from "@/lib/notifications/reminder-window"
import { MedicationReminderToast } from "./MedicationReminderToast"

export function MedicationReminders() {
  const { user, loading } = useCurrentUser()
  const userId = user?.id ?? null
  const [result, setResult] = useState<{
    userId: string
    groups: ReminderGroup[]
  } | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (loading) return
    void syncPush(userId).catch(() => {
      window.dispatchEvent(new Event("push-settings-changed"))
    })
  }, [userId, loading])

  useEffect(() => {
    if (!userId) return
    let active = true
    let sequence = 0
    const refresh = async () => {
      const request = ++sequence
      const timestamp = new Date()
      setNow(timestamp)
      try {
        const groups = await loadReminders(timestamp)
        if (active && request === sequence) setResult({ userId, groups })
      } catch {
        if (active && request === sequence) setResult({ userId, groups: [] })
      }
    }
    const visible = () => {
      if (document.visibilityState === "visible") void refresh()
    }
    const changed = () => void refresh()
    const storage = (event: StorageEvent) => {
      if (event.key === "eldercare:medication-change") void refresh()
    }
    void refresh()
    const interval = setInterval(() => void refresh(), 30_000)
    const clock = setInterval(() => setNow(new Date()), 1000)
    window.addEventListener("focus", changed)
    window.addEventListener("medication-changed", changed)
    window.addEventListener("storage", storage)
    document.addEventListener("visibilitychange", visible)
    return () => {
      active = false
      clearInterval(interval)
      clearInterval(clock)
      window.removeEventListener("focus", changed)
      window.removeEventListener("medication-changed", changed)
      window.removeEventListener("storage", storage)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [userId])

  const groups =
    !loading && userId && result?.userId === userId
      ? result.groups.filter((group) =>
          group.doses.some((dose) =>
            isReminderDue(dose.scheduled_time, dose.status, now)
          )
        )
      : []
  useReminderSound(
    userId,
    groups.map((group) => group.key)
  )
  if (!groups.length) return null
  return (
    <aside
      aria-label="Nhắc uống thuốc"
      aria-live="polite"
      className="pointer-events-none fixed top-2 right-2 z-40 w-[calc(100%-1rem)] max-w-[25rem] sm:top-4 sm:right-4 print:hidden"
    >
      <div className="max-h-[calc(100dvh-1rem)] space-y-3 overflow-y-auto overscroll-contain p-2 sm:max-h-[calc(100dvh-2rem)]">
        {groups.map((group) => (
          <MedicationReminderToast
            key={`${userId}:${group.key}`}
            group={group}
          />
        ))}
      </div>
    </aside>
  )
}
