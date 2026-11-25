export const CHAT_QUESTION_LIMIT = 2000
export const CHAT_ANSWER_LIMIT = 4000
export const CHAT_HISTORY_TURNS = 6
export const CHAT_TOKEN_LIMIT = 320_000
export const CHAT_ERROR =
  "Không thể nhận phản hồi từ chatbot. Vui lòng thử lại."

export type ChatTurn = { question: string; answer: string }

export type ChatRequest = {
  groupId: string
  question: string
  historyToken?: string
}

export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "done"; historyToken: string }
  | { type: "error"; error: string }
