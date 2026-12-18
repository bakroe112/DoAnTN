"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  fallAlerts,
  fallPushEndpoint,
  type FallSettings,
} from "@/lib/notifications/fall-alerts"
import { errorMessage } from "@/lib/utils/error-message"

export function useFallAlertSettings(userId: string) {
  const [status, setStatus] = useState<FallSettings | null>(null)
  const [endpoint, setEndpoint] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const requestId = useRef(0)
  const invalidateRequests = useCallback(() => {
    requestId.current++
  }, [])

  const refresh = useCallback(async () => {
    const request = ++requestId.current
    try {
      const currentEndpoint = await fallPushEndpoint(userId).catch(() => null)
      const data = await fallAlerts<FallSettings>({
        action: "status",
        endpoint: currentEndpoint,
      })
      if (request === requestId.current) {
        setStatus(data)
        setEndpoint(currentEndpoint)
      }
    } catch (failure) {
      if (request === requestId.current)
        setError(errorMessage(failure, "Không thể tải cài đặt cảnh báo."))
    }
  }, [userId])

  const pending = Object.values(status?.links ?? {}).some(
    (link) => link.state !== "linked"
  )
  useEffect(() => {
    const reload = () => {
      if (!writing.current) void refresh()
    }
    reload()
    window.addEventListener("focus", reload)
    window.addEventListener("push-settings-changed", reload)
    const interval = pending ? window.setInterval(reload, 3500) : null
    return () => {
      invalidateRequests()
      window.removeEventListener("focus", reload)
      window.removeEventListener("push-settings-changed", reload)
      if (interval !== null) window.clearInterval(interval)
    }
  }, [refresh, pending, invalidateRequests])

  async function change(operation: () => Promise<unknown>, message?: string) {
    if (writing.current) return
    writing.current = true
    setBusy(true)
    setError(null)
    setNotice(null)
    requestId.current++
    try {
      await operation()
      if (message) setNotice(message)
    } catch (failure) {
      setError(errorMessage(failure, "Không thể cập nhật cảnh báo."))
    } finally {
      await refresh()
      writing.current = false
      setBusy(false)
    }
  }

  function retry() {
    setError(null)
    void refresh()
  }

  return { status, endpoint, error, notice, busy, change, retry }
}
