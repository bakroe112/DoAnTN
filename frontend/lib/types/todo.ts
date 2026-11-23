export type TodoPriority = "low" | "normal" | "high"
export type TodoFilter = "all" | "pending" | "completed" | "overdue"
export type TodoStatus = "pending" | "completed" | "overdue" | "late"

export interface Todo {
  id: string
  user_id: string
  title: string
  scheduled_date: string
  due_time: string | null
  priority: TodoPriority
  completed: boolean
  completed_late: boolean
  created_at: string
  updated_at: string
}

export type TodoDraft = Pick<
  Todo,
  "title" | "scheduled_date" | "due_time" | "priority"
>
export type TodoUpdate = Partial<TodoDraft & Pick<Todo, "completed">>
export type TodoCalendarRange = { start: string; end: string }
export type TodoCalendarView = "dayGridMonth" | "timeGridWeek" | "timeGridDay"
export type TodoCalendarPosition = { date: string; view: TodoCalendarView }
export type TodoView = { daily: Todo[]; overdue: Todo[]; calendar?: Todo[] }

export const todoPriorities: Record<TodoPriority, string> = {
  low: "Thấp",
  normal: "Bình thường",
  high: "Cao",
}

export const todoStatusLabels: Record<TodoStatus, string> = {
  pending: "Chưa xong",
  completed: "Đã xong",
  overdue: "Quá hạn",
  late: "Trễ hạn",
}

export const todoFilters: Record<TodoFilter, string> = {
  all: "Tất cả",
  pending: "Chưa xong",
  completed: "Đã xong",
  overdue: "Quá hạn",
}
