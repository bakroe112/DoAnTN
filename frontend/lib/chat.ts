export const CHAT_QUESTION_LIMIT = 2000
export const CHAT_ANSWER_LIMIT = 4000
export const CHAT_HISTORY_TURNS = 6
export const CHAT_TOKEN_LIMIT = 320_000
export const CHAT_ERROR =
  "Không thể nhận phản hồi từ chatbot. Vui lòng thử lại."

export function chatErrorMessage(status: number): string {
  switch (status) {
    case 400:
      return "Yêu cầu chatbot không hợp lệ. Vui lòng kiểm tra câu hỏi."
    case 401:
      return "Vui lòng đăng nhập để dùng chatbot."
    case 403:
      return "Bạn không có quyền truy cập nhóm chăm sóc này."
    case 409:
      return "Lịch sử hỏi đáp không còn hợp lệ. Vui lòng gửi lại câu hỏi."
    case 429:
      return "Có quá nhiều yêu cầu. Vui lòng thử lại sau."
    default:
      return CHAT_ERROR
  }
}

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
