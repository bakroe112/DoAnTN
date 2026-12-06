"use client"

import { SentIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useEffect, useId, useRef, useState } from "react"
import { MESSAGE_MAX_LENGTH, validateMessage } from "@/lib/group-messages"
import { sendGroupMessage } from "@/lib/services/group-messages"
import { errorMessage } from "@/lib/utils/error-message"
import { Textarea } from "@/src/components/ui/textarea"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { MessageComposerTools, MessageDraftFile } from "./MessageComposerTools"

export function MessageComposer({
  userId,
  groupId,
  onSent,
}: {
  userId: string
  groupId: string
  onSent: () => void
}) {
  const id = useId()
  const [content, setContent] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const lifetime = useRef<object | null>(null)
  useEffect(() => {
    lifetime.current = {}
    return () => {
      lifetime.current = null
    }
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current) return
    const scope = lifetime.current
    locked.current = true
    setError(null)
    try {
      const text = validateMessage(content, Boolean(file))
      setBusy(true)
      await sendGroupMessage(userId, groupId, text, file)
      if (lifetime.current !== scope) return
      setContent("")
      setFile(null)
      onSent()
    } catch (cause) {
      if (lifetime.current === scope)
        setError(
          errorMessage(cause, "Không thể gửi tin nhắn. Vui lòng thử lại.")
        )
    } finally {
      locked.current = false
      if (lifetime.current === scope) setBusy(false)
    }
  }

  const length = Array.from(content.trim()).length
  function insertEmoji(emoji: string) {
    const input = textarea.current
    const start = input?.selectionStart ?? content.length
    const end = input?.selectionEnd ?? content.length
    setContent(content.slice(0, start) + emoji + content.slice(end))
    requestAnimationFrame(() => {
      input?.focus()
      input?.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }
  return (
    <form
      onSubmit={submit}
      className="space-y-2 rounded-card border bg-card/80 p-3 sm:px-4"
    >
      <label htmlFor={id} className="text-sm font-medium">
        Tin nhắn
      </label>
      <Textarea
        ref={textarea}
        id={id}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229
          )
            return
          event.preventDefault()
          if (
            !event.repeat &&
            !busy &&
            (length > 0 || file) &&
            length <= MESSAGE_MAX_LENGTH
          )
            event.currentTarget.form?.requestSubmit()
        }}
        placeholder="Nhập tin nhắn cho nhóm..."
        rows={2}
        disabled={busy}
        aria-invalid={length > MESSAGE_MAX_LENGTH || Boolean(error)}
        aria-describedby={`${id}-status`}
        className="max-h-32 min-h-14 resize-y bg-card"
      />
      {file && (
        <MessageDraftFile
          file={file}
          busy={busy}
          onRemove={() => setFile(null)}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <MessageComposerTools
            busy={busy}
            onEmoji={insertEmoji}
            onFile={setFile}
            onError={setError}
          />
          <p id={`${id}-status`} className="text-xs text-muted-foreground">
            {length}/{MESSAGE_MAX_LENGTH}
          </p>
        </div>
        <IconButton
          type="submit"
          disabled={busy || (!length && !file) || length > MESSAGE_MAX_LENGTH}
          busyLabel={busy ? "Đang gửi tin nhắn..." : undefined}
          icon={SentIcon}
          label="Gửi tin nhắn"
        />
      </div>
      <FeedbackMessage>{error}</FeedbackMessage>
    </form>
  )
}
