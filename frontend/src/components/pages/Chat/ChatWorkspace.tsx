import { useLayoutEffect, useRef, useState } from "react"
import { useVoicePipeline } from "@/hooks/use-voice-pipeline"
import { CHAT_ERROR, CHAT_QUESTION_LIMIT } from "@/lib/chat"
import { ChatRequestError, requestChat } from "@/lib/chat-client"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"
import { Card } from "@/src/components/ui/card"
import { ChatComposer } from "./ChatComposer"
import { ChatMessages, type DisplayTurn } from "./ChatMessages"

export type ChatConversation = { turns: DisplayTurn[]; historyToken?: string }

export function ChatWorkspace({
  groupId,
  conversation,
  onConversationChange,
  onAccessChanged,
}: {
  groupId: string
  conversation: ChatConversation
  onConversationChange: (conversation: ChatConversation) => void
  onAccessChanged: () => void
}) {
  const [input, setInput] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<DisplayTurn | null>(null)
  const inFlight = useRef<AbortController | null>(null)

  useLayoutEffect(() => () => inFlight.current?.abort(), [])

  async function send(raw: string, voiceSignal?: AbortSignal) {
    if (inFlight.current)
      throw new UserFacingError("Unity đang trả lời câu hỏi trước.")
    voiceSignal?.throwIfAborted()
    const question = raw.trim()
    if (!question || Array.from(question).length > CHAT_QUESTION_LIMIT) {
      throw new UserFacingError("Vui lòng nhập câu hỏi từ 1 đến 2.000 ký tự.")
    }

    const controller = new AbortController()
    inFlight.current = controller
    const signal = voiceSignal
      ? AbortSignal.any([voiceSignal, controller.signal])
      : controller.signal
    const turn: DisplayTurn = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      question,
      answer: "",
    }
    setPending(turn)
    setError(null)

    try {
      const result = await requestChat(
        { groupId, question, historyToken: conversation.historyToken },
        signal,
        (answer) => {
          if (!signal.aborted) setPending({ ...turn, answer })
        }
      )
      signal.throwIfAborted()
      onConversationChange({
        turns: [...conversation.turns, { ...turn, answer: result.answer }],
        historyToken: result.historyToken,
      })
      return result.answer
    } catch (cause) {
      if (signal.aborted) throw cause
      const message = errorMessage(cause, CHAT_ERROR)
      if (
        cause instanceof ChatRequestError &&
        [401, 403, 409].includes(cause.status)
      ) {
        onConversationChange({ turns: [] })
        if (cause.status !== 409) onAccessChanged()
      }
      if (!voiceSignal) setError(message)
      throw new UserFacingError(message)
    } finally {
      inFlight.current = null
      if (!controller.signal.aborted) setPending(null)
    }
  }

  const voice = useVoicePipeline({
    onTranscriptReady: send,
    onError: setError,
  })

  function sendTyped() {
    void send(input).then(
      () => setInput(""),
      () => undefined
    )
  }

  return (
    <Card className="min-w-0 gap-0 overflow-hidden py-0">
      <ChatMessages turns={conversation.turns} pending={pending} />
      <ChatComposer
        voice={voice}
        input={input}
        busy={pending !== null}
        error={error}
        onInputChange={setInput}
        onVoiceToggle={() => {
          setError(null)
          voice.toggleVoice()
        }}
        onSend={sendTyped}
      />
    </Card>
  )
}
