import { UserFacingError } from "@/lib/utils/error-message"
import type {
  Todo,
  TodoDraft,
  TodoFilter,
  TodoStatus,
  TodoUpdate,
} from "./types/todo.ts"

export function todoToday(now = Date.now()): string {
  return new Date(now + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function todoDeadline(todo: Pick<Todo, "scheduled_date" | "due_time">) {
  const start = Date.parse(`${todo.scheduled_date}T00:00:00+07:00`)
  return todo.due_time === null
    ? start + 24 * 60 * 60 * 1000
    : Date.parse(
        `${todo.scheduled_date}T${todo.due_time.length === 5 ? `${todo.due_time}:00` : todo.due_time}+07:00`
      )
}

type TodoStatusFields = Pick<
  Todo,
  "completed" | "completed_late" | "scheduled_date" | "due_time"
>

function isTodoCompleted(todo: Pick<Todo, "completed" | "completed_late">) {
  return todo.completed && !todo.completed_late
}

export function getTodoStatus(
  todo: TodoStatusFields,
  now = Date.now()
): TodoStatus {
  if (todo.completed) return isTodoCompleted(todo) ? "completed" : "late"
  return now >= todoDeadline(todo) ? "overdue" : "pending"
}

export function isTodoOverdue(todo: TodoStatusFields, now = Date.now()) {
  const status = getTodoStatus(todo, now)
  return status === "overdue" || status === "late"
}

export function sortTodos(todos: Todo[]): Todo[] {
  const rank = { high: 0, normal: 1, low: 2 }
  return [...todos].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      rank[a.priority] - rank[b.priority] ||
      (a.due_time ?? "24:00").localeCompare(b.due_time ?? "24:00") ||
      a.scheduled_date.localeCompare(b.scheduled_date) ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id)
  )
}

export function filterTodos(todos: Todo[], filter: TodoFilter, now: number) {
  return sortTodos(
    todos.filter((todo) => {
      if (filter === "pending") return !todo.completed
      if (filter === "completed") return isTodoCompleted(todo)
      if (filter === "overdue") return isTodoOverdue(todo, now)
      return true
    })
  )
}

export function todoProgress(todos: Todo[]) {
  const total = todos.length
  const completed = todos.filter(isTodoCompleted).length
  return {
    total,
    completed,
    percent: total ? Math.round((completed / total) * 100) : 0,
  }
}

export function validateTodoUpdate(input: TodoUpdate): TodoUpdate {
  const result: TodoUpdate = {}
  if (input.title !== undefined) {
    const title = input.title.trim()
    if (!title || Array.from(title).length > 200)
      throw new UserFacingError("Tên công việc cần từ 1 đến 200 ký tự")
    result.title = title
  }
  if (input.scheduled_date !== undefined) {
    const date = input.scheduled_date
    const parsed = new Date(`${date}T00:00:00Z`)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < "0001-01-01" ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    )
      throw new UserFacingError("Vui lòng chọn ngày thực hiện hợp lệ")
    result.scheduled_date = date
  }
  if (input.due_time !== undefined) {
    if (
      input.due_time !== null &&
      !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(input.due_time)
    )
      throw new UserFacingError("Giờ đến hạn không hợp lệ")
    result.due_time = input.due_time
  }
  if (input.priority !== undefined) {
    if (!["low", "normal", "high"].includes(input.priority))
      throw new UserFacingError("Mức ưu tiên không hợp lệ")
    result.priority = input.priority
  }
  if (input.completed !== undefined) {
    if (typeof input.completed !== "boolean")
      throw new UserFacingError("Trạng thái không hợp lệ")
    result.completed = input.completed
  }
  return result
}

export function validateTodoDraft(input: TodoDraft): TodoDraft {
  const result = validateTodoUpdate(input)
  if (
    !result.title ||
    !result.scheduled_date ||
    !result.priority ||
    result.due_time === undefined
  )
    throw new UserFacingError("Vui lòng nhập đầy đủ thông tin công việc")
  return result as TodoDraft
}
