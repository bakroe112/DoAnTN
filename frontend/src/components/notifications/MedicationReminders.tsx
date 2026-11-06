"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import {
  loadReminders,
  type ReminderGroup,
} from "@/lib/notifications/reminders"
import { syncPush } from "@/lib/notifications/push"
import { isReminderDue } from "@/lib/notifications/reminder-window"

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
  if (!groups.length) return null
  return (
    <aside
      aria-label="Nhắc uống thuốc"
      aria-live="polite"
      className="space-y-2 border-b border-primary/20 bg-primary/5 px-4 py-3"
    >
      {groups.map((group) => (
        <div
          key={group.key}
          className="flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          <div>
            <p className="font-semibold">
              Đến giờ uống thuốc: {group.elderlyName} - {group.time}
            </p>
            <p>
              {group.doses
                .map((dose) => `${dose.medication_name} (${dose.dosage})`)
                .join(", ")}
            </p>
          </div>
          <Link
            href={group.url}
            className="shrink-0 font-medium text-primary underline"
          >
            Xem lịch uống
          </Link>
        </div>
      ))}
    </aside>
  )
}
