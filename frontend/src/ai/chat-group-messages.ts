import type { ChatTurn } from "@/lib/chat"

export type ChatGroupMessage = { content: string; created_at: string }

const COMMON_WORDS = new Set(
  "anh ban bao ben biet cac cai can cho chung co con cua da dang dau day de do duoc gi giup hay hom hoi khong khi lai la lam luc minh moi mot nao nay ngay nguoi nhom noi qua ra rang sao se su the thi theo thong tin toi tren trong tu va ve voi".split(
    " "
  )
)

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
}

function terms(text: string) {
  return new Set(
    (normalize(text).match(/[a-z0-9]+/g) ?? []).filter(
      (word) => word.length > 1 && !COMMON_WORDS.has(word)
    )
  )
}

function relevance(content: string, query: Set<string>) {
  let score = 0
  for (const word of terms(content)) if (query.has(word)) score++
  return score
}

export function selectChatGroupMessages(
  recent: ChatGroupMessage[],
  question: string,
  history: ChatTurn[]
) {
  const current = terms(question)
  const previous = terms(history.at(-1)?.question ?? "")
  const asksAboutMessages =
    /\b(tin nhan|tin moi|nhan tin|nhan gi|gui gi|doan chat|tro chuyen|trao doi|thao luan|noi gi|tom tat|cap nhat)\b/
  const broadRequest =
    asksAboutMessages.test(normalize(question)) ||
    (current.size < 3 &&
      asksAboutMessages.test(normalize(history.at(-1)?.question ?? "")))

  return recent
    .filter((row) => row.content.trim())
    .map((row, index) => ({
      row,
      index,
      score:
        relevance(row.content, current) * 3 + relevance(row.content, previous),
    }))
    .filter(({ score }) => score > 0 || broadRequest)
    .sort(
      (first, second) =>
        second.score - first.score || first.index - second.index
    )
    .slice(0, 12)
    .sort((first, second) => second.index - first.index)
    .map(({ row }) => ({
      text: row.content.slice(0, 1000),
      sentAt: row.created_at,
    }))
}
