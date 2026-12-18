"use client"

import { Button } from "@/src/components/ui/button"
import { Switch } from "@/src/components/ui/switch"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { useFallAlertSettings } from "@/lib/hooks/use-fall-alert-settings"
import { chatChannels, fallAlerts } from "@/lib/notifications/fall-alerts"
import { FallAlertChannel } from "./FallAlertChannel"

export function FallAlertSettings({ userId }: { userId: string }) {
  const { status, endpoint, error, notice, busy, change, retry } =
    useFallAlertSettings(userId)
  const channels = status
    ? chatChannels.filter(
        (channel) => status.available.includes(channel) || status.links[channel]
      )
    : []

  return (
    <section
      className="space-y-3 rounded-card border bg-card card-background p-4"
      aria-labelledby="fall-alert-settings-title"
    >
      <h3 id="fall-alert-settings-title" className="font-semibold">
        Cảnh báo té ngã và nhắc thuốc
      </h3>
      {!status && !error && (
        <FeedbackMessage variant="info">Đang tải cài đặt...</FeedbackMessage>
      )}
      {status && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 basis-36">
              <p id="fall-push-label" className="text-sm font-medium">
                Cảnh báo té ngã trên thiết bị này
              </p>
              <p
                id="fall-push-status"
                className="text-sm text-muted-foreground"
              >
                {!status.pushAvailable
                  ? "Dịch vụ thông báo đẩy chưa sẵn sàng."
                  : !endpoint
                    ? "Hãy bật thông báo trình duyệt ở mục trên."
                    : "Nhận cảnh báo từ các nhóm chăm sóc của bạn khi đã đóng trang."}
              </p>
            </div>
            <Switch
              aria-labelledby="fall-push-label"
              aria-describedby="fall-push-status"
              checked={status.push}
              disabled={
                busy || !endpoint || (!status.push && !status.pushAvailable)
              }
              onCheckedChange={(enabled) =>
                void change(() =>
                  fallAlerts({
                    action: enabled ? "push_on" : "push_off",
                    endpoint,
                  })
                )
              }
            />
          </div>
          {channels.length === 0 && (
            <FeedbackMessage variant="info">
              Chưa có ứng dụng nhắn tin nào sẵn sàng để liên kết.
            </FeedbackMessage>
          )}
          {channels.map((channel) => (
            <FallAlertChannel
              key={channel}
              channel={channel}
              groups={status.groups}
              available={status.available.includes(channel)}
              busy={busy}
              link={status.links[channel]}
              medicationAvailable={
                status.medicationAvailable?.includes(channel) ?? false
              }
              medicationEnabled={status.medicationEnabled?.[channel] ?? false}
              change={change}
            />
          ))}
        </>
      )}
      <FeedbackMessage variant="success">{notice}</FeedbackMessage>
      <FeedbackMessage>{error}</FeedbackMessage>
      {error && (
        <Button type="button" variant="outline" disabled={busy} onClick={retry}>
          Thử lại
        </Button>
      )}
    </section>
  )
}
