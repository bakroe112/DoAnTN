import { createClient } from "@/lib/supabase/server"
import { handleChatRequest } from "@/src/ai/chat-request"
import { streamChatAnswer } from "@/src/ai/chatting"

export const runtime = "nodejs"

export function POST(request: Request) {
  return handleChatRequest(request, {
    createClient,
    streamAnswer: streamChatAnswer,
    getHistorySecret: () => process.env.CHAT_HISTORY_SECRET,
  })
}
