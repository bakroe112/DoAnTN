import { UserFacingError } from "@/lib/utils/error-message"
import type {
  Todo,
  TodoCalendarRange,
  TodoDraft,
  TodoUpdate,
  TodoView,
} from "../types/todo"
import { todoToday, validateTodoDraft, validateTodoUpdate } from "../todos"
import { getServiceClient } from "./client"

async function currentClient(expectedUserId: string) {
  const client = getServiceClient()
  const { data, error } = await client.auth.getUser()
  if (error) throw error
  if (!data.user || data.user.id !== expectedUserId)
    throw new UserFacingError("Tài khoản đã thay đổi. Vui lòng tải lại trang")
  return client
}

export function todoOverdueCandidates(today: string) {
  return `completed_late.eq.true,and(completed.eq.false,scheduled_date.lte.${today})`
}

async function readTodos(
  userId: string,
  date: string,
  overdue: boolean,
  range?: TodoCalendarRange
) {
  const client = getServiceClient()
  const rows: Todo[] = []
  const size = 500
  for (let offset = 0; ; offset += size) {
    let query = client.from("todos").select("*").eq("user_id", userId)
    query = range
      ? query.gte("scheduled_date", range.start).lt("scheduled_date", range.end)
      : overdue
        ? query.or(todoOverdueCandidates(date))
        : query.eq("scheduled_date", date)
    const { data, error } = await query
      .order("id")
      .range(offset, offset + size - 1)
    if (error) throw error
    rows.push(...(data as Todo[]))
    if (data.length < size) return rows
  }
}

export async function getTodoView(key: string): Promise<TodoView> {
  const [userId, date, overdue, today, range] = JSON.parse(key) as [
    string,
    string,
    boolean,
    string,
    TodoCalendarRange?,
  ]
  const [daily, overdueRows, calendar] = await Promise.all([
    readTodos(userId, date, false),
    overdue && !range
      ? readTodos(userId, today || todoToday(), true)
      : Promise.resolve([]),
    range ? readTodos(userId, date, false, range) : Promise.resolve(undefined),
  ])
  return { daily, overdue: overdueRows, ...(calendar && { calendar }) }
}

export async function createTodo(
  userId: string,
  draft: TodoDraft
): Promise<Todo> {
  const payload = validateTodoDraft(draft)
  const client = await currentClient(userId)
  const { data, error } = await client
    .from("todos")
    .insert({ ...payload, user_id: userId })
    .select("*")
    .single()
  if (error) throw error
  return data as Todo
}

export async function updateTodo(
  userId: string,
  id: string,
  patch: TodoUpdate
): Promise<Todo> {
  const payload = validateTodoUpdate(patch)
  const client = await currentClient(userId)
  const { data, error } = await client
    .from("todos")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single()
  if (error) throw error
  return data as Todo
}

export async function deleteTodo(userId: string, id: string): Promise<Todo> {
  const client = await currentClient(userId)
  const { data, error } = await client
    .from("todos")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("*")
    .single()
  if (error) throw error
  return data as Todo
}
