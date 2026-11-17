"use client"

import { useEffect } from "react"
import { createClient } from "@/lib/supabase/browser"
import { getCameraEvents, getCameras } from "@/lib/services/cameras"
import { useResource } from "./use-resource"

export function useCameraCheck(groupId: string) {
  const cameras = useResource(groupId, getCameras, "Không thể tải camera")
  const events = useResource(groupId, getCameraEvents, "Không thể tải lịch sử phát hiện")
  const refreshCameras = cameras.refresh
  const refreshEvents = events.refresh
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "hidden") return
      refreshCameras()
      refreshEvents()
    }
    const interval = setInterval(refresh, 5000)
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", refresh)
    const client = createClient()
    const channel = client.channel(`camera-events:${groupId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public",
        table: "camera_detection_events", filter: `group_id=eq.${groupId}` }, refreshEvents)
      .subscribe((status) => { if (status === "SUBSCRIBED") refreshEvents() })
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", refresh)
      void client.removeChannel(channel)
    }
  }, [groupId, refreshCameras, refreshEvents])
  return { cameras, events }
}
