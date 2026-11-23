import type { EventInput } from "@fullcalendar/react"
import { todoStatusLabels } from "./types/todo.ts"
import type { Todo, TodoFilter, TodoStatus } from "./types/todo.ts"
import { filterTodos, getTodoStatus } from "./todos.ts"

export const TODO_TIME_ZONE = "Asia/Ho_Chi_Minh"
export type TodoCalendarStatus = TodoStatus
export const todoCalendarLabels = todoStatusLabels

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
    const status = getTodoStatus(todo, now)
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
