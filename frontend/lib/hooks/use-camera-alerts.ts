"use client"

import { useEffect, useState } from "react"
import { getCameraEvents } from "@/lib/services/cameras"
import type { CameraDetectionEvent } from "@/lib/types/camera"

export function useCameraAlerts(userId: string | null, groupIds: string[]) {
  const scope = JSON.stringify([userId, [...groupIds].sort()])
  const [result, setResult] = useState<{
    scope: string
    events: CameraDetectionEvent[]
  } | null>(null)

  useEffect(() => {
    const [user, groups] = JSON.parse(scope) as [string | null, string[]]
    if (!user || !groups.length) return
    let active = true
    let pending = false
    const startedAt = Date.now()
    const seen = new Map<string, Set<string>>()
    const refresh = async () => {
      if (pending) return
      pending = true
      try {
        await Promise.allSettled(
          groups.map(async (groupId) => {
            const { events } = await getCameraEvents(groupId)
            if (!active) return
            const previous = seen.get(groupId)
            const fresh = events.filter(
              (event) =>
                event.group_id === groupId &&
                !previous?.has(event.id) &&
                (previous !== undefined ||
                  Date.parse(event.occurred_at) >= startedAt)
            )
            seen.set(groupId, new Set(events.map((event) => event.id)))
            if (!fresh.length) return
            setResult((current) => ({
              scope,
              events: [
                ...fresh,
                ...(current?.scope === scope ? current.events : []),
              ].sort(
                (a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)
              ),
            }))
          })
        )
      } finally {
        pending = false
      }
    }
    const visible = () => {
      if (document.visibilityState === "visible") void refresh()
    }
    void refresh()
    const timer = setInterval(visible, 5000)
    window.addEventListener("focus", visible)
    document.addEventListener("visibilitychange", visible)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener("focus", visible)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [scope])

  const dismiss = (id: string) =>
    setResult((current) =>
      current?.scope === scope
        ? {
            ...current,
            events: current.events.filter((event) => event.id !== id),
          }
        : current
    )
  return { events: result?.scope === scope ? result.events : [], dismiss }
}
