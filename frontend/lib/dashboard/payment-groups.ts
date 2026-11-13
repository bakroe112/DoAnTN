import type { PaymentReportRow } from "../types/dashboard.ts"
import type { PaymentGroup } from "../types/dashboard-detail.ts"

export function paymentGroups(rows: PaymentReportRow[]): PaymentGroup[] {
  const groups = new Map<string, PaymentGroup>()
  for (const payment of rows) {
    const id = payment.caregiver_id || `payment:${payment.id}`
    if (!groups.has(id))
      groups.set(id, {
        id,
        name: payment.caregiver_name || "Người nhận trước đây",
        count: 0,
        total: 0,
        work: { hour: 0, day: 0, month: 0 },
        payments: [],
      })
    const group = groups.get(id)!
    group.count++
    group.total += Number(payment.total)
    if (!Number.isSafeInteger(group.total))
      throw new Error("Số liệu vượt giới hạn tổng hợp chính xác.")
    group.payments.push(payment)
    if (!payment.billing_unit || payment.quantity === undefined) {
      group.work = { hour: null, day: null, month: null }
      continue
    }
    const unit = payment.billing_unit
    const quantity = Number(payment.quantity)
    const hundredths = Math.round(quantity * 100)
    if (
      !Object.hasOwn(group.work, unit) ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isSafeInteger(hundredths) ||
      Math.abs(quantity * 100 - hundredths) > 1e-6
    )
      throw new Error("Khoản thanh toán chứa số lượng công không hợp lệ.")
    if (group.work[unit] !== null) {
      const sum = Math.round(group.work[unit]! * 100) + hundredths
      if (!Number.isSafeInteger(sum))
        throw new Error("Số liệu vượt giới hạn tổng hợp chính xác.")
      group.work[unit] = sum / 100
    }
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      payments: group.payments.sort(
        (a, b) =>
          b.paid_on.localeCompare(a.paid_on) ||
          (b.created_at ?? "").localeCompare(a.created_at ?? "") ||
          b.id.localeCompare(a.id)
      ),
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.name.localeCompare(b.name, "vi") ||
        a.id.localeCompare(b.id)
    )
}
