"use client"

import { useEffect, useState } from "react"
import { Switch } from "@/src/components/ui/switch"
import { disablePush, enablePush } from "@/lib/notifications/push"
import {
  pushEnabled,
  pushOwner,
  pushSupported,
} from "@/lib/notifications/push-state"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { errorMessage } from "@/lib/utils/error-message"

export function NotificationSettings({ userId }: { userId: string }) {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [permission, setPermission] =
    useState<NotificationPermission>("default")
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const refresh = async () => {
      const support = pushSupported()
      setSupported(support)
      if (!support) return
      setPermission(Notification.permission)
      try {
        const registration = await navigator.serviceWorker.getRegistration("/")
        const subscription = await registration?.pushManager.getSubscription()
        const owner = await pushOwner()
        if (active)
          setEnabled(
            !!subscription &&
              owner === userId &&
              pushEnabled(userId) &&
              Notification.permission === "granted"
          )
      } catch {
        if (active)
          setError(
            "Không thể đọc trạng thái thông báo. Vui lòng tải lại trang."
          )
      }
    }
    const changed = () => void refresh()
    void refresh()
    window.addEventListener("focus", changed)
    window.addEventListener("push-settings-changed", changed)
    window.addEventListener("storage", changed)
    return () => {
      active = false
      window.removeEventListener("focus", changed)
      window.removeEventListener("push-settings-changed", changed)
      window.removeEventListener("storage", changed)
    }
  }, [userId])

  async function toggle() {
    setBusy(true)
    setError(null)
    try {
      if (enabled) await disablePush(userId)
      else {
        //  Request permission directly from this click to retain user activation.
        const granted =
          Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission()
        setPermission(granted)
        if (granted !== "granted") return
        await enablePush(userId)
      }
      setEnabled(!enabled)
    } catch (failure) {
      setError(
        errorMessage(failure, "Không thể thay đổi thông báo. Vui lòng thử lại.")
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      className="space-y-3 card-background rounded-card border bg-card p-4"
      aria-labelledby="notifications-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-36 space-y-1">
          <h3 id="notifications-title" className="font-semibold">
            Thông báo nhắc thuốc và lịch hẹn
          </h3>
          <FeedbackMessage id="notification-status" variant="info">
            {busy
              ? "Đang cập nhật..."
              : supported === null
                ? "Đang kiểm tra quyền thông báo..."
                : !supported
                  ? "Trình duyệt hiện tại không hỗ trợ thông báo đẩy."
                  : permission === "denied"
                    ? "Hãy cho phép thông báo trong cài đặt trang web của trình duyệt."
                    : enabled
                      ? "Đã bật thông báo trên thiết bị này."
                      : "Chưa bật thông báo trên thiết bị này."}
          </FeedbackMessage>
        </div>
        <div className="flex min-h-10 shrink-0 items-center">
          <Switch
            aria-labelledby="notifications-title"
            aria-describedby="notification-status"
            aria-busy={busy}
            checked={enabled}
            disabled={!supported || busy || permission === "denied"}
            onCheckedChange={() => void toggle()}
          />
        </div>
      </div>
      <FeedbackMessage>{error}</FeedbackMessage>
    </section>
  )
}
