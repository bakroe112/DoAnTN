"use client"

import { useCallback, useEffect, useState } from "react"
import { getGroupMessages } from "../services/group-messages"
import { getServiceClient } from "../services/client"
import { useResource } from "./use-resource"

export function useGroupMessages(userId: string, groupId: string) {
  const key = JSON.stringify([userId, groupId])
  const resource = useResource(key, getGroupMessages, "Không thể tải tin nhắn.")
  const { refresh } = resource
  const [attempt, setAttempt] = useState(0)
  const [connection, setConnection] = useState<{
    key: string
    attempt: number
    ready: boolean
  } | null>(null)
  const reconnect = useCallback(() => {
    refresh()
    setAttempt((value) => value + 1)
  }, [refresh])

  useEffect(() => {
    let active = true
    const client = getServiceClient()
    const channel = client
      .channel(`messages:${groupId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "care_group_messages",
          filter: `group_id=eq.${groupId}`,
        },
        () => {
          if (active) refresh()
        }
      )
      .subscribe((status) => {
        if (!active) return
        setConnection({ key, attempt, ready: status === "SUBSCRIBED" })
        //  Refetch after every join, including reconnects, to catch missed inserts.
        if (status === "SUBSCRIBED") refresh()
      })
    const onFocus = () => {
      if (active) refresh()
    }
    window.addEventListener("focus", onFocus)
    window.addEventListener("online", reconnect)
    return () => {
      active = false
      window.removeEventListener("focus", onFocus)
      window.removeEventListener("online", reconnect)
      void client.removeChannel(channel).catch(() => {})
    }
  }, [groupId, key, attempt, refresh, reconnect])

  return {
    ...resource,
    connected:
      connection?.key === key &&
      connection.attempt === attempt &&
      connection.ready,
    reconnect,
  }
}
