import { useLayoutEffect, useRef, useState } from "react"
import { CHAT_ERROR, CHAT_QUESTION_LIMIT } from "@/lib/chat"
import { ChatRequestError, requestChat } from "@/lib/chat-client"
import { errorMessage } from "@/lib/utils/error-message"
import { ConversationHeader } from "@/src/components/messages/ConversationHeader"
import { ChatComposer } from "./ChatComposer"
import { ChatMessages, type DisplayTurn } from "./ChatMessages"
import { ChatAvatar } from "./ChatAvatar"
import styles from "@/src/components/messages/conversation-layout.module.css"

export type ChatConversation = { turns: DisplayTurn[]; historyToken?: string }

export function ChatWorkspace({
  groupId,
  groupName,
  conversation,
  onConversationChange,
  onAccessChanged,
}: {
  groupId: string
  groupName: string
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

    let answeredAt: string | undefined
    try {
      const result = await requestChat(
        { groupId, question, historyToken: conversation.historyToken },
        signal,
        (answer) => {
          if (signal.aborted) return
          if (answer) answeredAt ??= new Date().toISOString()
          setPending({ ...turn, answer, answeredAt })
        }
      )
      signal.throwIfAborted()
      onConversationChange({
        turns: [
          ...conversation.turns,
          {
            ...turn,
            answer: result.answer,
            answeredAt: answeredAt ?? new Date().toISOString(),
          },
        ],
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
    <section className={styles.thread} aria-label="Hội thoại với Unity">
      <ConversationHeader
        title="Unity"
        description={groupName}
        leading={<ChatAvatar className="size-12" />}
      />
      <ChatMessages turns={conversation.turns} pending={pending} />
      <ChatComposer
        input={input}
        busy={pending !== null}
        error={error}
        onInputChange={setInput}
        onSend={() => void send()}
      />
    </section>
  )
}
