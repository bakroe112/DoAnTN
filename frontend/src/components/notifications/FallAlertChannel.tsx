"use client"

import { useState } from "react"
import { Button, buttonVariants } from "@/src/components/ui/button"
import { MedicationChatSwitch } from "./MedicationChatSwitch"
import { Checkbox } from "@/src/components/ui/checkbox"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import {
  channelLabels,
  fallAlerts,
  type ChatChannel,
  type FallLink,
  type FallSettings,
  type LinkPrompt,
} from "@/lib/notifications/fall-alerts"

type Props = {
  available: boolean
  medicationAvailable: boolean
  medicationEnabled: boolean
  busy: boolean
  channel: ChatChannel
  link?: FallLink
  groups: FallSettings["groups"]
  change: (operation: () => Promise<unknown>, message?: string) => Promise<void>
}

export function FallAlertChannel({
  available,
  medicationAvailable,
  medicationEnabled,
  busy,
  channel,
  link,
  groups,
  change,
}: Props) {
  const [prompt, setPrompt] = useState<LinkPrompt | null>(null)
  const name = channelLabels[channel]
  const linked = link?.state === "linked"

  function start() {
    void change(async () => {
      setPrompt(await fallAlerts<LinkPrompt>({ action: "start", channel }))
    })
  }

  function disconnect() {
    void change(async () => {
      await fallAlerts({ action: "disconnect", channel })
      setPrompt(null)
    })
  }

  function save(groupId: string, selected: boolean) {
    if (!link) return
    const allowedIds = new Set(groups.map((group) => group.id))
    const selectedIds = link.groupIds.filter(
      (id) => id !== groupId && allowedIds.has(id)
    )
    if (selected) selectedIds.push(groupId)
    void change(() =>
      fallAlerts({ action: "groups", channel, groupIds: selectedIds })
    )
  }

  return (
    <div className="space-y-3 border-t pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-medium">{name}</h4>
          <p className="text-sm text-muted-foreground">
            {linked
              ? `Đã liên kết · ${link.label || name}`
              : link
                ? "Đang chờ xác nhận"
                : "Chưa liên kết"}
          </p>
        </div>
        {link ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={disconnect}
            aria-label={`${linked ? "Ngắt liên kết" : "Hủy liên kết"} ${name}`}
          >
            {linked ? "Ngắt liên kết" : "Hủy"}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={busy || !available}
            onClick={start}
            aria-label={`Liên kết ${name}`}
          >
            Liên kết
          </Button>
        )}
      </div>
      {!available && (
        <FeedbackMessage variant="info">
          Kênh tạm thời chưa sẵn sàng.
        </FeedbackMessage>
      )}
      {available && link?.state === "pending" && (
        <>
          <FeedbackMessage variant="info">
            {prompt
              ? channel === "telegram"
                ? "Bấm Start trong Telegram rồi quay lại đây."
                : "Gửi mã trong cuộc trò chuyện rồi quay lại đây."
              : "Tiếp tục trong cuộc trò chuyện đã mở, hoặc hủy để tạo mã mới."}
          </FeedbackMessage>
          {prompt && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                className={buttonVariants({ variant: "primary-outline" })}
                href={prompt.url}
                target="_blank"
                rel="noreferrer"
              >
                Mở {name}
              </a>
              {prompt.code && (
                <code className="text-sm break-all select-all">
                  {prompt.code}
                </code>
              )}
            </div>
          )}
        </>
      )}
      {available && link?.state === "confirm" && (
        <Button
          type="button"
          disabled={busy}
          onClick={() =>
            void change(async () => {
              await fallAlerts({ action: "confirm", channel, linkId: link.id })
              setPrompt(null)
            })
          }
        >
          Xác nhận {link.label || name}
        </Button>
      )}
      {linked && (
        <>
          <fieldset className="space-y-1" disabled={busy}>
            <legend className="mb-1 text-sm font-medium">Nhóm nhận tin</legend>
            {groups.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Bạn chưa có nhóm chăm sóc.
              </p>
            )}
            {groups.map((group) => (
              <label
                key={group.id}
                className="flex min-h-10 items-center gap-2 text-sm"
              >
                <Checkbox
                  checked={link.groupIds.includes(group.id)}
                  onCheckedChange={(checked) =>
                    save(group.id, checked === true)
                  }
                />
                {group.name}
              </label>
            ))}
          </fieldset>
          {(channel === "telegram" || channel === "messenger") && (
            <MedicationChatSwitch
              name={name}
              enabled={medicationEnabled}
              available={medicationAvailable}
              busy={busy}
              onChange={(enabled) =>
                void change(() =>
                  fallAlerts({
                    action: enabled ? "medication_on" : "medication_off",
                    channel,
                  })
                )
              }
            />
          )}
          {/* <Button
            type="button"
            variant="outline"
            disabled={busy || !available}
            onClick={() =>
              void change(
                () => fallAlerts({ action: "test", channel }),
                `Đã xếp hàng tin thử. Kiểm tra cuộc trò chuyện trên ${name}.`
              )
            }
          >
            Gửi tin thử
          </Button> */}
        </>
      )}
    </div>
  )
}
