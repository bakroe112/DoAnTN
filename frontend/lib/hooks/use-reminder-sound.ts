"use client"

import { useEffect, useRef } from "react"
import {
  enableNotificationSound,
  playNotificationSound,
} from "@/lib/notifications/sound"

export function useReminderSound(userId: string | null, groupKeys: string[]) {
  const played = useRef(new Set<string>())
  const reminders = JSON.stringify(groupKeys)

  useEffect(() => {
    if (!userId) return
    let active = true
    const keys = (JSON.parse(reminders) as string[]).map(
      (key) => `${userId}:${key}`
    )
    const notify = () => {
      if (!active || !keys.some((key) => !played.current.has(key))) return
      if (playNotificationSound()) {
        for (const key of keys) played.current.add(key)
      }
    }
    //  Browsers unlock audio after a click or key press in the application.
    const unlock = () => {
      void enableNotificationSound().then(notify)
    }
    window.addEventListener("click", unlock, true)
    window.addEventListener("keydown", unlock, true)
    notify()
    return () => {
      active = false
      window.removeEventListener("click", unlock, true)
      window.removeEventListener("keydown", unlock, true)
    }
  }, [userId, reminders])
}
