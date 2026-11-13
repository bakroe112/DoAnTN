import type {
  ChartBucket,
  DailyReport,
  DailyRow,
  ReportRange,
} from "../types/dashboard.ts"
import { addDays, reportGrouping } from "./dates.ts"

export function uniqueRows<T extends { id: string }>(rows: T[]): T[] {
  return [...new Map(rows.map((row) => [row.id, row])).values()]
}
export function dailyRows(range: ReportRange, width: number): DailyRow[] {
  const rows: DailyRow[] = []
  for (let date = range.from; date < range.until; date = addDays(date, 1))
    rows.push({ date, values: Array(width).fill(0) })
  return rows
}
export function sumValues(
  rows: { values: number[] }[],
  width: number
): number[] {
  return rows.reduce(
    (sum, row) =>
      sum.map((value, index) => {
        const next = value + row.values[index]
        if (!Number.isSafeInteger(next))
          throw new Error("Số liệu vượt giới hạn tổng hợp chính xác.")
        return next
      }),
    Array<number>(width).fill(0)
  )
}
export function finishReport(
  daily: DailyRow[],
  recordCount: number
): DailyReport {
  return {
    recordCount,
    daily,
    totals: sumValues(daily, daily[0]?.values.length ?? 0),
  }
}
export function groupDailyRows(
  daily: DailyRow[],
  range: ReportRange
): ChartBucket[] {
  const grouping = reportGrouping(range)
  const buckets = new Map<string, ChartBucket>()
  for (const row of daily) {
    if (row.date < range.from || row.date >= range.until) continue
    const weekday = new Date(`${row.date}T00:00:00Z`).getUTCDay()
    const key =
      grouping === "day"
        ? row.date
        : grouping === "week"
          ? addDays(row.date, -((weekday + 6) % 7))
          : row.date.slice(0, 7)
    const existing = buckets.get(key)
    if (existing) {
      existing.until = addDays(row.date, 1)
      existing.values = sumValues([existing, row], row.values.length)
    } else
      buckets.set(key, {
        from: row.date,
        until: addDays(row.date, 1),
        values: [...row.values],
      })
  }
  return [...buckets.values()]
}
