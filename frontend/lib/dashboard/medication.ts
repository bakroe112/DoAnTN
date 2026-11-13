import type {
  MedicationReport,
  MedicationReportRow,
  ReportRange,
} from "../types/dashboard.ts"
import type { MedicationGroup } from "../types/dashboard-detail.ts"
import { reportDate } from "./dates.ts"
import { dailyRows, finishReport, uniqueRows } from "./series.ts"

const statuses = ["TAKEN", "SKIPPED", "MISSED", "PENDING"]
export function summarizeMedication(
  rows: MedicationReportRow[],
  range: ReportRange
): MedicationReport {
  const daily = dailyRows(range, 5)
  const byDate = new Map(daily.map((row) => [row.date, row]))
  let count = 0
  const groups = new Map<string, MedicationGroup>()
  for (const log of uniqueRows(rows)) {
    const status = statuses.indexOf(log.status)
    if (status === -1 || !Number.isFinite(Date.parse(log.occurred_at)))
      throw new Error(
        "Lịch sử thuốc chứa trạng thái hoặc thời điểm không hợp lệ."
      )
    const row = byDate.get(reportDate(new Date(log.occurred_at)))
    if (!row) continue
    row.values[status]++
    row.values[4]++
    count++
    const id = log.elderly_id || `unknown:${log.id}`
    if (!groups.has(id))
      groups.set(id, {
        id,
        name: log.elderly_name || "Người cao tuổi chưa có tên",
        values: [0, 0, 0, 0, 0],
        logs: [],
      })
    const person = groups.get(id)!
    person.values[status]++
    person.values[4]++
    person.logs.push(log)
  }
  return {
    ...finishReport(daily, count),
    groups: [...groups.values()]
      .map((group) => ({
        ...group,
        logs: group.logs.sort(
          (a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)
        ),
      }))
      .sort(
        (a, b) =>
          b.values[2] - a.values[2] ||
          b.values[1] - a.values[1] ||
          a.name.localeCompare(b.name, "vi")
      ),
  }
}
