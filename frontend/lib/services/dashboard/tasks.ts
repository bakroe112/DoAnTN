import type { ReportRange, TodoReportRow } from "../../types/dashboard"
import { reportDate, validateReportRange } from "../../dashboard/dates"
import { todoOverdueCandidates } from "../todos"
import { assertReportUser } from "./access"
import { readReportPages, REPORT_PAGE_SIZE } from "./pagination"

export async function getTaskReportRows(key: string) {
  const [userId, input] = JSON.parse(key) as [string, ReportRange]
  const range = validateReportRange(input)
  const client = await assertReportUser(userId)
  const rows = await readReportPages<TodoReportRow>((after) => {
    let query = client
      .from("todos")
      .select("id,title,scheduled_date,due_time,completed,completed_late,priority")
      .eq("user_id", userId)
      .gte("scheduled_date", range.from)
      .lt("scheduled_date", range.until)
      .order("id")
      .limit(REPORT_PAGE_SIZE)
    if (after) query = query.gt("id", after)
    return query
  })
  await assertReportUser(userId)
  return rows
}

export async function getOverdueReportRows(key: string) {
  const [userId, today = reportDate()] = JSON.parse(key) as [string, string]
  const client = await assertReportUser(userId)
  const rows = await readReportPages<TodoReportRow>((after) => {
    let query = client
      .from("todos")
      .select("id,scheduled_date,due_time,completed,completed_late")
      .eq("user_id", userId)
      .or(todoOverdueCandidates(today))
      .order("id")
      .limit(REPORT_PAGE_SIZE)
    if (after) query = query.gt("id", after)
    return query
  })
  await assertReportUser(userId)
  return rows
}
