import { useLayoutEffect, useRef, useState } from "react"
import { CHAT_ERROR, CHAT_QUESTION_LIMIT } from "@/lib/chat"
import { ChatRequestError, requestChat } from "@/lib/chat-client"
import { errorMessage } from "@/lib/utils/error-message"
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

  async function send() {
    if (inFlight.current) return
    const question = input.trim()
    if (!question || Array.from(question).length > CHAT_QUESTION_LIMIT) {
      return
    }

    const controller = new AbortController()
    inFlight.current = controller
    const { signal } = controller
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
      setInput("")
    } catch (cause) {
      if (signal.aborted) return
      if (
        cause instanceof ChatRequestError &&
        [401, 403, 409].includes(cause.status)
      ) {
        onConversationChange({ turns: [] })
        if (cause.status !== 409) onAccessChanged()
      }
      setError(errorMessage(cause, CHAT_ERROR))
    } finally {
      inFlight.current = null
      if (!signal.aborted) setPending(null)
    }
  }

  return (
    <Card className="min-w-0 gap-0 overflow-hidden py-0">
      <ChatMessages turns={conversation.turns} pending={pending} />
      <ChatComposer
        input={input}
        busy={pending !== null}
        error={error}
        onInputChange={setInput}
        onSend={() => void send()}
      />
    </Card>
  )
}
