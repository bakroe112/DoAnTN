import {
  CHAT_ANSWER_LIMIT,
  CHAT_ERROR,
  CHAT_QUESTION_LIMIT,
  CHAT_TOKEN_LIMIT,
  chatErrorMessage,
  type ChatEvent,
  type ChatRequest,
} from "@/lib/chat"
import {
  getChatGroupAccess,
  loadChatGroupContext,
  type ChatSupabase,
} from "./chat-group-context"
import { issueChatHistory, readChatHistory } from "./chat-history"
import type { streamChatAnswer } from "./chatting"

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const REQUEST_LIMIT = CHAT_TOKEN_LIMIT + CHAT_QUESTION_LIMIT * 6 + 512
const NO_CACHE = { "Cache-Control": "no-store, no-transform" }

function errorResponse(status: number) {
  return Response.json({ error: chatErrorMessage(status) }, { status, headers: NO_CACHE })
}

async function readRequest(request: Request): Promise<ChatRequest | null> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
  if (contentType !== "application/json" || !request.body) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let raw = ""
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > REQUEST_LIMIT) {
        await reader.cancel()
        return null
      }
      raw += decoder.decode(chunk.value, { stream: true })
    }
    const body = JSON.parse(
      raw + decoder.decode()
    ) as Partial<ChatRequest> | null
    if (!body || typeof body.groupId !== "string" || !UUID.test(body.groupId))
      return null
    const question =
      typeof body.question === "string" ? body.question.trim() : ""
    if (!question || Array.from(question).length > CHAT_QUESTION_LIMIT)
      return null
    const { historyToken } = body
    if (
      historyToken !== undefined &&
      (typeof historyToken !== "string" ||
        !historyToken ||
        historyToken.length > CHAT_TOKEN_LIMIT)
    )
      return null
    return { groupId: body.groupId.toLowerCase(), question, historyToken }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

function streamReply(
  open: (signal: AbortSignal) => Promise<AsyncIterable<string>>,
  historyTokenFor: (answer: string) => string,
  requestSignal: AbortSignal
) {
  const cancellation = new AbortController()
  const signal = AbortSignal.any([requestSignal, cancellation.signal])
  const encoder = new TextEncoder()
  let iterator: AsyncIterator<string> | undefined
  let answer = ""

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      function emit(event: ChatEvent) {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      }

      try {
        signal.throwIfAborted()
        iterator ??= (await open(signal))[Symbol.asyncIterator]()
        let chunk = await iterator.next()
        while (!chunk.done && !chunk.value) chunk = await iterator.next()
        signal.throwIfAborted()
        if (!chunk.done) {
          const text = chunk.value.slice(0, CHAT_ANSWER_LIMIT - answer.length)
          answer += text
          if (text) emit({ type: "delta", text })
          if (answer.length < CHAT_ANSWER_LIMIT) return
          await iterator.return?.()
          signal.throwIfAborted()
        }

        if (!answer.trim()) throw new Error("Empty answer")
        emit({ type: "done", historyToken: historyTokenFor(answer) })
        controller.close()
      } catch (error) {
        if (cancellation.signal.aborted) return
        if (!signal.aborted) {
          const upstreamStatus =
            error instanceof Error && "status" in error && typeof error.status === "number"
              ? error.status
              : undefined
          console.error("[chat] Failed to stream answer", { upstreamStatus })
          emit({ type: "error", error: CHAT_ERROR })
        }
        controller.close()
      }
    },
    async cancel() {
      cancellation.abort()
      await iterator?.return?.()
    },
  })

  return new Response(body, {
    headers: {
      ...NO_CACHE,
      "Content-Type": "application/x-ndjson; charset=utf-8",
    },
  })
}

type ChatDependencies = {
  createClient: () => Promise<ChatSupabase>
  streamAnswer: typeof streamChatAnswer
  getHistorySecret: () => string | undefined
}

export async function handleChatRequest(
  request: Request,
  dependencies: ChatDependencies
) {
  const body = await readRequest(request)
  if (!body) return errorResponse(400)
  const { groupId, question, historyToken } = body
  let stage = "initialize Supabase session"
  try {
    const client = await dependencies.createClient()
    const {
      data: { user },
      error,
    } = await client.auth.getUser()
    if (error || !user)
      return errorResponse(401)
    const { signal } = request
    stage = "check group access"
    const group = await getChatGroupAccess(client, user.id, groupId, signal)
    if (!group) return errorResponse(403)

    const secret = dependencies.getHistorySecret()
    if (!secret || Buffer.byteLength(secret) < 32) {
      console.error("[chat] CHAT_HISTORY_SECRET is missing or shorter than 32 bytes")
      return errorResponse(503)
    }
    stage = "read chat history"
    const scope = { userId: user.id, groupId }
    const history =
      historyToken === undefined
        ? []
        : readChatHistory(secret, scope, historyToken)
    if (!history) return errorResponse(409)

    stage = "prepare care group answer"
    const context = await loadChatGroupContext(
      client,
      group,
      question,
      history,
      signal
    )
    stage = "recheck group access"
    const currentAccess = await getChatGroupAccess(client, user.id, groupId, signal)
    if (!currentAccess || currentAccess.role !== group.role) return errorResponse(403)
    signal.throwIfAborted()
    return streamReply(
      (streamSignal) => dependencies.streamAnswer(question, history, context, streamSignal),
      (answer) =>
        issueChatHistory(secret, scope, [...history, { question, answer }]),
      signal
    )
  } catch {
    if (!request.signal.aborted) console.error("[chat] Failed to prepare answer", { stage })
    return errorResponse(503)
  }
}
