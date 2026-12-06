"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Download01Icon } from "@hugeicons/core-free-icons"
import { getMessageFileUrl } from "@/lib/services/message-files"
import { messageFileSize } from "@/lib/message-files"
import type { GroupMessage } from "@/lib/types/group-message"
import { errorMessage } from "@/lib/utils/error-message"
import { HeartbeatTrace } from "@/src/components/ui/heartbeat-loader"
import { useErrorToast } from "@/src/components/notifications/error-toasts"

export function MessageAttachment({ message }: { message: GroupMessage }) {
  const [busy, setBusy] = useState(false)
  const showErrorToast = useErrorToast()
  async function download() {
    if (busy) return
    setBusy(true)
    try {
      const url = await getMessageFileUrl(message.id)
      const link = document.createElement("a")
      link.href = url
      link.download = message.file_name || "file"
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (cause) {
      showErrorToast("Không thể tải tệp đính kèm", errorMessage(cause, "Vui lòng thử lại."))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="min-w-0 space-y-1">
      <button
        type="button"
        disabled={busy}
        aria-busy={busy}
        onClick={() => void download()}
        aria-label={`Tải file ${message.file_name}`}
        className="flex w-full min-w-0 items-center gap-3 rounded-xl bg-black/5 px-3 py-2 text-left whitespace-normal hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-current disabled:opacity-60 dark:bg-white/10"
      >
        <HugeiconsIcon icon={Download01Icon} className="size-5 shrink-0" />
        <span className="min-w-0">
          <span className="block text-sm font-medium [overflow-wrap:anywhere]">
            {message.file_name}
          </span>
          <span className="block text-xs opacity-75">
            {busy ? <HeartbeatTrace compact className="h-4" /> : messageFileSize(message.file_size ?? 0)}
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">{busy ? "Đang tải tệp đính kèm" : null}</span>
    </div>
  )
}
