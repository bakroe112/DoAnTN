import { useId } from "react"
import { SentIcon } from "@hugeicons/core-free-icons"
import type { useVoicePipeline } from "@/hooks/use-voice-pipeline"
import { CHAT_QUESTION_LIMIT } from "@/lib/chat"
import { AudioVisualizer } from "@/src/components/ui/audio-visualizer"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { IconButton } from "@/src/components/ui/icon-button"
import { Textarea } from "@/src/components/ui/textarea"
import { VoiceButton, VoiceStatus } from "@/src/components/ui/voice-button"

export function ChatComposer({
  voice,
  input,
  busy,
  error,
  onInputChange,
  onVoiceToggle,
  onSend,
}: {
  voice: ReturnType<typeof useVoicePipeline>
  input: string
  busy: boolean
  error: string | null
  onInputChange: (value: string) => void
  onVoiceToggle: () => void
  onSend: () => void
}) {
  const id = useId()
  const length = Array.from(input.trim()).length
  const tooLong = length > CHAT_QUESTION_LIMIT
  const disabled = voice.isActive || busy
  const canSend = !disabled && length > 0 && !tooLong

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) onSend()
      }}
      className="space-y-3 border-t p-4"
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
        rows={3}
        disabled={disabled}
        aria-invalid={tooLong}
        aria-describedby={`${id}-status`}
        className="mt-2 max-h-40 min-h-20 resize-y"
      />
      {voice.isActive && (
        <div className="space-y-2" role="status">
          <VoiceStatus
            state={voice.state}
            transcript={voice.currentTranscript}
          />
          {voice.state === "user-speaking" && (
            <AudioVisualizer isActive audioLevel={voice.audioLevel} />
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <VoiceButton
            state={voice.state}
            onClick={onVoiceToggle}
            disabled={!voice.canToggle || (busy && !voice.isActive)}
          />
          <p id={`${id}-status`} className="text-xs text-muted-foreground">
            {length}/{CHAT_QUESTION_LIMIT}
          </p>
        </div>
        <IconButton
          type="submit"
          disabled={!canSend}
          busyLabel={busy ? "Đang chờ phản hồi..." : undefined}
          icon={SentIcon}
          label="Gửi câu hỏi cho Unity"
        />
      </div>
      <FeedbackMessage>
        {tooLong
          ? "Câu hỏi không được quá 2.000 ký tự."
          : (error ??
            (voice.unavailable
              ? "Tính năng giọng nói chưa sẵn sàng. Vui lòng tải lại trang."
              : null))}
      </FeedbackMessage>
    </form>
  )
}
