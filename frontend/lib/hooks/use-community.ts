"use client"

import { useCallback, useEffect, useState } from "react"
import { getServiceClient } from "../services/client"
import { errorMessage } from "../utils/error-message"
export { useAccountAccess as useCommunity } from "./use-account-access"
export function useCommunityAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = useCallback(
    async (work: () => Promise<unknown>) => {
      if (busy) return false
      setBusy(true)
      setError(null)
      try {
        await work()
        return true
      } catch (cause) {
        setError(errorMessage(cause, "Không thể thực hiện. Vui lòng thử lại."))
        return false
      } finally {
        setBusy(false)
      }
    },
    [busy]
  )
  return { busy, error, run }
}
export function useCommunityRealtime(table: string, filter: string | undefined, refresh: () => void) {
  const [connected, setConnected] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const client = getServiceClient()
    const channel = client
      .channel(`community:${table}:${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, refresh)
      .subscribe((status) => {
        if (!active) return
        setConnected(status === "SUBSCRIBED")
        if (status === "SUBSCRIBED") refresh()
      })
    window.addEventListener("focus", refresh)
    const reconnect = () => {
      refresh()
      setAttempt((v) => v + 1)
    }
    window.addEventListener("online", reconnect)
    return () => {
      active = false
      window.removeEventListener("focus", refresh)
      window.removeEventListener("online", reconnect)
      void client.removeChannel(channel).catch(() => {})
    }
  }, [table, filter, refresh, attempt])
  return connected
}
