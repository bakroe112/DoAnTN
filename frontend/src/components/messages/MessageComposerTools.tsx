"use client"

import { useRef, useState } from "react"
import { Popover } from "@base-ui/react/popover"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Attachment01Icon,
  Cancel01Icon,
  SmileIcon,
} from "@hugeicons/core-free-icons"
import {
  MESSAGE_FILE_ACCEPT,
  messageFileSize,
  validateMessageFile,
} from "@/lib/message-files"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"

const emojis = [
  "😀",
  "😊",
  "😂",
  "🥰",
  "😍",
  "😎",
  "🤔",
  "😢",
  "😭",
  "😮",
  "😅",
  "🥳",
  "👍",
  "👎",
  "👏",
  "🙏",
  "💪",
  "👌",
  "❤️",
  "💚",
  "🎉",
  "✅",
  "🌷",
  "☀️",
]

export function MessageComposerTools({
  busy,
  onEmoji,
  onFile,
  onError,
}: {
  busy: boolean
  onEmoji: (emoji: string) => void
  onFile: (file: File) => void
  onError: (error: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <div className="flex items-center gap-1">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          disabled={busy}
          aria-label="Chọn emoji"
          title="Chọn emoji"
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-primary"
            />
          }
        >
          <HugeiconsIcon icon={SmileIcon} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            side="top"
            align="start"
            sideOffset={8}
            className="z-50"
          >
            <Popover.Popup className="w-64 rounded-card border bg-popover p-3 text-popover-foreground shadow-lg">
              <Popover.Title className="mb-2 px-1 text-xs font-medium text-muted-foreground">
                Biểu cảm
              </Popover.Title>
              <div className="grid grid-cols-6 gap-1">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={emoji}
                    className="flex size-9 items-center justify-center rounded-lg text-xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() => {
                      setOpen(false)
                      onEmoji(emoji)
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={busy}
        aria-label="Đính kèm file"
        title="Đính kèm file, tối đa 10 MB"
        className="text-primary"
        onClick={() => input.current?.click()}
      >
        <HugeiconsIcon icon={Attachment01Icon} />
      </Button>
      <input
        ref={input}
        type="file"
        accept={MESSAGE_FILE_ACCEPT}
        className="hidden"
        disabled={busy}
        aria-label="Chọn file đính kèm"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (!file) return
          try {
            validateMessageFile(file)
            onError(null)
            onFile(file)
          } catch (cause) {
            onError(errorMessage(cause, "Không thể chọn file."))
          }
        }}
      />
    </div>
  )
}

export function MessageDraftFile({
  file,
  busy,
  onRemove,
}: {
  file: File
  busy: boolean
  onRemove: () => void
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-card border bg-muted/50 px-3 py-2 text-sm">
      <HugeiconsIcon
        icon={Attachment01Icon}
        className="size-4 shrink-0 text-primary"
      />
      <span className="min-w-0 flex-1 truncate" title={file.name}>
        {file.name}
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {messageFileSize(file.size)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={busy}
        onClick={onRemove}
        aria-label="Bỏ file đính kèm"
      >
        <HugeiconsIcon icon={Cancel01Icon} />
      </Button>
    </div>
  )
}
