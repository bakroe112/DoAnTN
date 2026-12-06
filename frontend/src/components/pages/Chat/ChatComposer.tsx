import { useId } from "react"
import { SentIcon } from "@hugeicons/core-free-icons"
import { CHAT_QUESTION_LIMIT } from "@/lib/chat"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { IconButton } from "@/src/components/ui/icon-button"
import { Textarea } from "@/src/components/ui/textarea"

export function ChatComposer({
  input,
  busy,
  error,
  onInputChange,
  onSend,
}: {
  input: string
  busy: boolean
  error: string | null
  onInputChange: (value: string) => void
  onSend: () => void
}) {
  const id = useId()
  const length = Array.from(input.trim()).length
  const tooLong = length > CHAT_QUESTION_LIMIT
  const canSend = !busy && length > 0 && !tooLong

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) onSend()
      }}
      className="space-y-2 rounded-card border bg-card/80 p-3 sm:px-4"
    >
      <label htmlFor={id} className="text-sm font-medium">
        Câu hỏi
      </label>
      <Textarea
        id={id}
        value={input}
        onChange={(event) => onInputChange(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229
          )
            return
          event.preventDefault()
          if (!event.repeat && canSend)
            event.currentTarget.form?.requestSubmit()
        }}
        placeholder="Nhập câu hỏi cho Unity..."
        rows={2}
        disabled={busy}
        aria-invalid={tooLong}
        aria-describedby={`${id}-status`}
        className="max-h-32 min-h-14 resize-y bg-card"
      />
      <div className="flex items-center justify-between gap-3">
        <p id={`${id}-status`} className="text-xs text-muted-foreground">
          {length}/{CHAT_QUESTION_LIMIT}
        </p>
        <IconButton
          type="submit"
          disabled={!canSend}
          busyLabel={busy ? "Đang chờ phản hồi..." : undefined}
          icon={SentIcon}
          label="Gửi câu hỏi cho Unity"
        />
      </div>
      <FeedbackMessage>
        {tooLong ? "Câu hỏi không được quá 2.000 ký tự." : error}
      </FeedbackMessage>
    </form>
  )
}
