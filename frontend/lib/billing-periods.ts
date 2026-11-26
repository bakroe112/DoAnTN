import { UserFacingError } from "@/lib/utils/error-message"

export function billingToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function isBillingDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= "0001-01-01" &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  )
}

export function billingMonthRange(month: string) {
  if (!month) return { from: null, until: null }
  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    month < "0001-01" ||
    month > "9998-12"
  )
    throw new UserFacingError("Tháng không hợp lệ.")
  const [year, value] = month.split("-").map(Number)
  const next =
    value === 12
      ? `${year + 1}-01`
      : `${year}-${String(value + 1).padStart(2, "0")}`
  return { from: `${month}-01`, until: `${next.padStart(7, "0")}-01` }
}

export function payrollPeriod(month: string) {
  if (!month) throw new UserFacingError("Vui lòng chọn tháng lương.")
  const { from, until } = billingMonthRange(month)
  const end = new Date(`${until}T00:00:00Z`)
  end.setUTCDate(end.getUTCDate() - 1)
  return { period_start: from!, period_end: end.toISOString().slice(0, 10) }
}

export const formatBillingDate = (value: string) =>
  value.split("-").reverse().join("/")
