import { SentIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { KeyboardEventHandler } from "react"
import type { useVoicePipeline } from "@/hooks/use-voice-pipeline"
import { Input } from "@/src/components/ui/input"
import { VoiceButton, VoiceStatus } from "@/src/components/ui/voice-button"
import { AudioVisualizer } from "@/src/components/ui/audio-visualizer"

export function ChatComposer({
  voice,
  input,
  loading,
  onInputChange,
  onKeyDown,
  onVoiceToggle,
  onSend,
}: {
  voice: ReturnType<typeof useVoicePipeline>
  input: string
  loading: boolean
  onInputChange: (value: string) => void
  onKeyDown: KeyboardEventHandler<HTMLInputElement>
  onVoiceToggle: () => void
  onSend: () => void
}) {
  return (
    <>
      {voice.isActive && (
        <div className="border-t bg-muted/30 px-4 py-3">
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            <VoiceStatus
              state={voice.state}
              transcript={voice.currentTranscript}
            />
            {voice.state === "user-speaking" && (
              <AudioVisualizer isActive={true} audioLevel={voice.audioLevel} />
            )}
          </div>
        </div>
      )}
      <div className="mt-2 border-t bg-background px-4 py-4">
        <div className="mx-auto flex max-w-2xl gap-2">
          <VoiceButton
            state={voice.state}
            onClick={onVoiceToggle}
            disabled={loading || !voice.canToggle}
          />
          <Input
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Nhập câu hỏi..."
            disabled={loading || voice.isActive}
            className="flex-1"
          />
          <IconButton
            onClick={onSend}
            disabled={loading || !input.trim() || voice.isActive}
            icon={SentIcon}
            label="Gửi câu hỏi cho trợ lý"
          />
        </div>
      </div>
    </>
  )
}
