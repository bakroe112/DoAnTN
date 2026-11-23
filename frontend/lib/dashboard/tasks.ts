import type {
  ReportRange,
  TodoReport,
  TodoReportRow,
} from "../types/dashboard.ts"
import type { TaskGroup } from "../types/dashboard-detail.ts"
import { getTodoStatus, isTodoOverdue } from "../todos.ts"
import { dailyRows, finishReport, uniqueRows } from "./series.ts"

export function reportTaskOverdue(todo: TodoReportRow, now: number) {
  return isTodoOverdue(todo, now)
}
export function summarizeTasks(
  rows: TodoReportRow[],
  range: ReportRange,
  now = Date.now()
): TodoReport {
  const daily = dailyRows(range, 4)
  const byDate = new Map(daily.map((row) => [row.date, row]))
  let count = 0
  const groups: TaskGroup[] = [
    { id: "overdue", name: "Quá hạn", highPriority: 0, tasks: [] },
    {
      id: "pending",
      name: "Chưa hoàn thành và chưa quá hạn",
      highPriority: 0,
      tasks: [],
    },
    { id: "completed", name: "Đã hoàn thành", highPriority: 0, tasks: [] },
  ]
  for (const todo of uniqueRows(rows)) {
    const row = byDate.get(todo.scheduled_date)
    if (!row) continue
    const status = getTodoStatus(todo, now)
    const overdue = status === "overdue" || status === "late"
    row.values[0]++
    row.values[status === "completed" ? 1 : 2]++
    if (overdue) row.values[3]++
    count++
    const group = groups[status === "completed" ? 2 : overdue ? 0 : 1]
    group.tasks.push(todo)
    if (todo.priority === "high") group.highPriority++
  }
  for (const group of groups)
    group.tasks.sort(
      (a, b) =>
        a.scheduled_date.localeCompare(b.scheduled_date) ||
        (a.due_time ?? "23:59").localeCompare(b.due_time ?? "23:59") ||
        a.id.localeCompare(b.id)
    )
  return { ...finishReport(daily, count), groups }
}
export function summarizeOverdue(rows: TodoReportRow[], now = Date.now()) {
  return {
    overdueAllTime: uniqueRows(rows).filter((row) =>
      reportTaskOverdue(row, now)
    ).length,
  }
}
