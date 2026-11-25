import { CHAT_ERROR, type ChatEvent, type ChatRequest } from "./chat"

export class ChatRequestError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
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
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new ChatRequestError(
      typeof result?.error === "string" ? result.error : CHAT_ERROR,
      response.status
    )
  }
  if (
    !response.body ||
    !response.headers.get("content-type")?.startsWith("application/x-ndjson")
  ) {
    throw new Error(CHAT_ERROR)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let answer = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      signal.throwIfAborted()
      if (done) throw new Error(CHAT_ERROR)
      buffer += decoder.decode(value, { stream: true })
      let newline = buffer.indexOf("\n")
      while (newline !== -1) {
        const event = JSON.parse(buffer.slice(0, newline)) as ChatEvent
        buffer = buffer.slice(newline + 1)
        if (event.type === "error") throw new Error(event.error)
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
