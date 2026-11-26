import { UserFacingError } from "@/lib/utils/error-message"
import type { ReportGrouping, ReportRange } from "../types/dashboard.ts"

export const DAY_MS = 86_400_000
export function reportDate(now: number | Date = Date.now()): string {
  return new Date(Number(now) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
}
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "0001-01-01") return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
}
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}
export function rangeDays(range: ReportRange): number {
  return (
    (Date.parse(`${range.until}T00:00:00Z`) -
      Date.parse(`${range.from}T00:00:00Z`)) /
    DAY_MS
  )
}
export function validateReportRange(
  range: ReportRange,
  today = reportDate()
): ReportRange {
  if (!validDate(range.from) || !validDate(range.until) || rangeDays(range) < 1)
    throw new UserFacingError("Vui lòng chọn khoảng ngày hợp lệ.")
  if (rangeDays(range) > 366) throw new UserFacingError("Khoảng báo cáo tối đa 366 ngày.")
  if (range.until > addDays(today, 1))
    throw new UserFacingError("Không thể chọn ngày trong tương lai.")
  return range
}
export function presetRange(days: number, today = reportDate()): ReportRange {
  return { from: addDays(today, 1 - days), until: addDays(today, 1) }
}
export function reportGrouping(range: ReportRange): ReportGrouping {
  const days = rangeDays(range)
  return days <= 30 ? "day" : days <= 90 ? "week" : "month"
}
export function formatReportDate(date: string): string {
  return date.split("-").reverse().join("/")
}
export function timestampBounds(range: ReportRange) {
  return {
    from: `${range.from}T00:00:00+07:00`,
    until: `${range.until}T00:00:00+07:00`,
  }
}
