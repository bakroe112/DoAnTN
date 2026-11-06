"use client"

import { useEffect, useState } from "react"
import { openNotificationPanel } from "@/lib/notifications/panel"
import { Button } from "@/src/components/ui/button"
import { disablePush, enablePush } from "@/lib/notifications/push"
import {
  pushEnabled,
  pushOwner,
  pushSupported,
} from "@/lib/notifications/push-state"

export function NotificationSettings({ userId }: { userId: string }) {
  const [supported, setSupported] = useState(false)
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
        failure instanceof Error
          ? failure.message
          : "Không thể thay đổi thông báo. Vui lòng thử lại."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      id="notification-settings"
      className="scroll-mt-6 space-y-3 rounded-xl border p-4"
      aria-labelledby="notifications-title"
    >
      <h2 id="notifications-title" className="font-semibold">
        Thông báo nhắc thuốc
      </h2>
      <p className="text-sm text-muted-foreground">
        Banner nhắc thuốc luôn hiển thị khi bạn mở ứng dụng. Bật thêm thông báo
        trình duyệt trên thiết bị này để nhận khi chuyển hoặc đóng tab.
      </p>
      <p className="text-sm" role="status">
        {!supported
          ? "Trình duyệt chưa hỗ trợ Web Push. Hãy dùng Chrome/Edge trên localhost hoặc HTTPS."
          : permission === "denied"
            ? "Thông báo đang bị chặn. Mở quyền của trang trong thanh địa chỉ, cho phép Thông báo rồi thử lại."
            : enabled
              ? "Đã bật thông báo trên thiết bị này."
              : "Chưa bật thông báo trên thiết bị này."}
      </p>
      <Button
        onClick={() => void toggle()}
        disabled={!supported || busy || permission === "denied"}
        variant="outline"
      >
        {busy
          ? "Đang cập nhật..."
          : enabled
            ? "Tắt thông báo"
            : "Bật thông báo"}
      </Button>
      <button
        type="button"
        onClick={openNotificationPanel}
        className="ml-4 text-sm text-primary underline"
      >
        Lịch sử thông báo
      </button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}
