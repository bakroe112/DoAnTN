import { createHmac, timingSafeEqual } from "node:crypto"
import { CHAT_HISTORY_TURNS, CHAT_TOKEN_LIMIT, type ChatTurn } from "@/lib/chat"

const HISTORY_LIFETIME = 8 * 60 * 60 * 1000

type Scope = { userId: string; groupId: string }
type History = Scope & { expiresAt: number; turns: ChatTurn[] }

function sign(secret: string, payload: string) {
  return createHmac("sha256", secret)
    .update(`eldercare-chat-v1.${payload}`)
    .digest("base64url")
}

export function issueChatHistory(
  secret: string,
  scope: Scope,
  turns: ChatTurn[]
) {
  const history: History = {
    ...scope,
    expiresAt: Date.now() + HISTORY_LIFETIME,
    turns: turns.slice(-CHAT_HISTORY_TURNS),
  }
  const payload = Buffer.from(JSON.stringify(history)).toString("base64url")
  return `${payload}.${sign(secret, payload)}`
}

export function readChatHistory(secret: string, scope: Scope, token: string) {
  if (token.length > CHAT_TOKEN_LIMIT) return null
  const [payload, signature, extra] = token.split(".", 3)
  if (!payload || !signature || extra !== undefined) return null
  const expected = Buffer.from(sign(secret, payload))
  const received = Buffer.from(signature)
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  )
    return null

  const history = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8")
  ) as History
  if (
    history.userId !== scope.userId ||
    history.groupId !== scope.groupId ||
    history.expiresAt <= Date.now()
  )
    return null
  return history.turns
}
