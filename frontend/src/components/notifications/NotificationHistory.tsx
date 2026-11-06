"use client"

import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useNotificationPanel } from "@/lib/hooks/use-notification-panel"
import { NotificationHistoryPanel } from "./NotificationHistoryPanel"

export function NotificationHistory() {
  const { user, loading } = useCurrentUser()
  const { open, changeOpen } = useNotificationPanel()
  if (loading || !user) return null
  return (
    <NotificationHistoryPanel
      key={user.id}
      userId={user.id}
      open={open}
      onOpenChange={changeOpen}
    />
  )
}
