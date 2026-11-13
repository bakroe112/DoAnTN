import type {
  PaymentReport,
  PaymentReportRow,
  ReportRange,
} from "../types/dashboard.ts"
import { dailyRows, finishReport, uniqueRows } from "./series.ts"
import { paymentGroups } from "./payment-groups.ts"

export function summarizePayments(
  rows: PaymentReportRow[],
  range: ReportRange
): PaymentReport {
  const daily = dailyRows(range, 4)
  const byDate = new Map(daily.map((row) => [row.date, row]))
  let count = 0
  const included: PaymentReportRow[] = []
  for (const payment of uniqueRows(rows)) {
    const row = byDate.get(payment.paid_on)
    if (!row) continue
    const amounts = [payment.care_delivery, payment.extra, payment.total].map(
      Number
    )
    if (
      amounts.some((value) => !Number.isSafeInteger(value) || value < 0) ||
      amounts[0] + amounts[1] !== amounts[2]
    )
      throw new Error("Khoản thanh toán chứa số tiền không hợp lệ.")
    row.values = row.values.map(
      (value, index) => value + [1, ...amounts][index]
    )
    count++
    included.push(payment)
  }
  return { ...finishReport(daily, count), groups: paymentGroups(included) }
}
