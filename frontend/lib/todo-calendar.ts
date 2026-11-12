import type { EventInput } from "@fullcalendar/react"
import type { Todo, TodoFilter } from "./types/todo.ts"
import { filterTodos, isTodoOverdue } from "./todos.ts"

export const TODO_TIME_ZONE = "Asia/Ho_Chi_Minh"
export type TodoCalendarStatus = "pending" | "completed" | "overdue"
export const todoCalendarLabels: Record<TodoCalendarStatus, string> = {
  pending: "Chưa xong",
  completed: "Đã xong",
  overdue: "Quá hạn",
}

export interface TodoCalendarEvent extends EventInput {
  id: string
  title: string
  start: string
  allDay: boolean
  extendedProps: { todo: Todo; status: TodoCalendarStatus }
}

export function buildTodoCalendarEvents(
  todos: Todo[],
  filter: TodoFilter,
  now: number
): TodoCalendarEvent[] {
  return filterTodos(todos, filter, now).map((todo) => {
    const status = todo.completed
      ? "completed"
      : isTodoOverdue(todo, now)
        ? "overdue"
        : "pending"
    return {
      id: todo.id,
      title: `${todo.title} · ${todoCalendarLabels[status]}`,
      start: todo.due_time
        ? `${todo.scheduled_date}T${todo.due_time.length === 5 ? `${todo.due_time}:00` : todo.due_time}+07:00`
        : todo.scheduled_date,
      allDay: todo.due_time === null,
      extendedProps: { todo, status },
    }
  })
}
