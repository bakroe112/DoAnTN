"use client"

import { useCallback, useEffect, useState } from "react"
import {
  getNotificationHistory,
  markNotificationsRead,
  type AppNotification,
} from "@/lib/notifications/history"

export function useNotificationHistory(userId: string, open: boolean) {
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    if (!open) return
    let active = true
    let sequence = 0
    const load = async () => {
      const request = ++sequence
      try {
        const notifications = await getNotificationHistory(userId)
        if (active && request === sequence) {
          setItems(notifications)
          setError(null)
        }
      } catch {
        if (active && request === sequence) {
          setItems([])
          setError("Không thể tải lịch sử thông báo. Vui lòng thử lại.")
        }
      } finally {
        if (active && request === sequence) setLoading(false)
      }
    }
    const visible = () => {
      if (document.visibilityState === "visible") void load()
    }
    void load()
    const interval = setInterval(() => void load(), 30_000)
    window.addEventListener("focus", visible)
    document.addEventListener("visibilitychange", visible)
    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener("focus", visible)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [userId, open, revision])

  async function markRead(target?: AppNotification) {
    if (busy) return false
    setBusy(true)
    setActionError(null)
    try {
      const readAt = await markNotificationsRead(userId, target)
      setItems((current) =>
        current.map((item) =>
          !target || (item.id === target.id && item.kind === target.kind)
            ? { ...item, read_at: item.read_at ?? readAt }
            : item
        )
      )
      return true
    } catch {
      setActionError("Không thể đánh dấu đã đọc. Vui lòng thử lại.")
      refresh()
      return false
    } finally {
      setBusy(false)
    }
  }
  return { items, loading, error, actionError, refresh, busy, markRead }
}
