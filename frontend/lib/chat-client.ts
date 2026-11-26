import { CHAT_ERROR, chatErrorMessage, type ChatEvent, type ChatRequest } from "./chat"
import { UserFacingError } from "./utils/error-message"

export class ChatRequestError extends UserFacingError {
  constructor(readonly status: number) {
    super(chatErrorMessage(status))
  }
}

export async function requestChat(
  request: ChatRequest,
  signal: AbortSignal,
  onDelta: (answer: string) => void
) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify(request),
  })
  if (!response.ok) throw new ChatRequestError(response.status)
  if (
    !response.body ||
    !response.headers.get("content-type")?.startsWith("application/x-ndjson")
  ) {
    throw new UserFacingError(CHAT_ERROR)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let answer = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      signal.throwIfAborted()
      if (done) throw new UserFacingError(CHAT_ERROR)
      buffer += decoder.decode(value, { stream: true })
      let newline = buffer.indexOf("\n")
      while (newline !== -1) {
        const event = JSON.parse(buffer.slice(0, newline)) as ChatEvent
        buffer = buffer.slice(newline + 1)
        if (event.type === "error") throw new UserFacingError(CHAT_ERROR)
        if (event.type === "done")
          return { answer, historyToken: event.historyToken }
        answer += event.text
        onDelta(answer)
        newline = buffer.indexOf("\n")
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
