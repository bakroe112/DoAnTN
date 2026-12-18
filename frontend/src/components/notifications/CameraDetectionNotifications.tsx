"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useCameraAlerts } from "@/lib/hooks/use-camera-alerts"
import { useReminderSound } from "@/lib/hooks/use-reminder-sound"
import { NotificationToast } from "./NotificationToast"

export function CameraDetectionNotifications() {
  const { user, loading } = useCurrentUser()
  const groups = useCareGroup()
  const userId =
    !loading && !groups.loading && !groups.error && !groups.refreshError
      ? (user?.id ?? null)
      : null
  if (!userId) return null
  return (
    <CameraAlerts
      key={userId}
      userId={userId}
      groupIds={groups.groups.map((group) => group.id)}
    />
  )
}

function CameraAlerts({
  userId,
  groupIds,
}: {
  userId: string
  groupIds: string[]
}) {
  const { events, dismiss } = useCameraAlerts(userId, groupIds)
  useReminderSound(
    userId,
    events.map((event) => `camera:${event.id}`)
  )

  return events.map((event) => {
    const title = event.event_type === "fall" ? "Cảnh báo té ngã" : "Cần kiểm tra"
    return (
      <NotificationToast
        key={`${userId}:${event.id}`}
        title={title}
        subtitle={`${event.camera_name} - ${new Date(event.occurred_at).toLocaleString("vi-VN", { hour12: false })}`}
        description={
          event.event_type === "fall"
            ? "Camera phát hiện dấu hiệu té ngã. Vui lòng kiểm tra ngay."
            : "Camera phát hiện dấu hiệu bất thường. Vui lòng kiểm tra."
        }
        severity={event.event_type === "fall" ? "danger" : "warning"}
        href={`/camera-check?groupId=${encodeURIComponent(event.group_id)}`}
        actionLabel="Xem camera"
        dismissLabel={`Đóng thông báo ${title} từ ${event.camera_name}`}
        onDismiss={() => dismiss(event.id)}
      />
    )
  })
}
