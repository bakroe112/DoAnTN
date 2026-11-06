"use client"

import { useEffect, useState } from "react"
import { OPEN_NOTIFICATION_PANEL } from "@/lib/notifications/panel"

export function useNotificationPanel() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const sync = () => setOpen(window.location.hash === "#notifications")
    const show = () => setOpen(true)
    sync()
    window.addEventListener("hashchange", sync)
    window.addEventListener("popstate", sync)
    window.addEventListener(OPEN_NOTIFICATION_PANEL, show)
    return () => {
      window.removeEventListener("hashchange", sync)
      window.removeEventListener("popstate", sync)
      window.removeEventListener(OPEN_NOTIFICATION_PANEL, show)
    }
  }, [])

  function changeOpen(value: boolean) {
    setOpen(value)
    if (!value && window.location.hash === "#notifications") {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      )
    }
  }
  return { open, changeOpen }
}
