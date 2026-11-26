import { UserFacingError } from "@/lib/utils/error-message"
import {
  billingUnits,
  type BillingUnit,
  type PaymentDraft,
} from "./types/billing.ts"
import {
  billingToday,
  isBillingDate,
  payrollPeriod,
} from "./billing-periods.ts"
export { billingToday, billingMonthRange } from "./billing-periods.ts"

export const BILLING_PAGE_SIZE = 20
const numberFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
})
const moneyFormat = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
})
export const formatQuantity = (value: number) => numberFormat.format(value)
export const formatMoney = (value: number) => moneyFormat.format(value)

export function paymentAmounts(quantity: string, rate: string, extra: string) {
  const hundredths = Math.round(Number(quantity) * 100)
  const careDelivery = Math.floor((hundredths * Number(rate) + 50) / 100)
  return { careDelivery, total: careDelivery + Number(extra) }
}

export function changePaymentUnit(
  draft: PaymentDraft,
  unit: BillingUnit
): PaymentDraft {
  return {
    ...draft,
    billing_unit: unit,
    quantity: unit === "month" ? "1" : "",
    unit_rate: "",
    period_start: "",
    period_end: "",
    payroll_month: unit === "month" ? draft.paid_on.slice(0, 7) : "",
  }
}

export function validatePaymentDraft(
  draft: PaymentDraft,
  today = billingToday()
) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      draft.caregiver_id
    )
  )
    throw new UserFacingError("Vui lòng chọn caregiver trong nhóm.")
  if (!isBillingDate(draft.paid_on) || draft.paid_on > today)
    throw new UserFacingError("Ngày thanh toán phải hợp lệ và không nằm trong tương lai.")
  if (!Object.hasOwn(billingUnits, draft.billing_unit))
    throw new UserFacingError("Loại công không hợp lệ.")
  const monthly = draft.billing_unit === "month"
  const period = monthly
    ? payrollPeriod(draft.payroll_month)
    : {
        period_start: draft.period_start,
        period_end: draft.period_end,
      }
  if (
    !isBillingDate(period.period_start) ||
    !isBillingDate(period.period_end) ||
    period.period_end < period.period_start
  )
    throw new UserFacingError(
      "Kỳ chăm sóc cần có ngày bắt đầu và kết thúc hợp lệ, đúng thứ tự."
    )
  const quantity = monthly ? 1 : Number(draft.quantity)
  if (
    !monthly &&
    (!/^\d+(\.\d{1,2})?$/.test(draft.quantity) ||
      quantity <= 0 ||
      quantity > 10000)
  )
    throw new UserFacingError(
      "Số lượng phải lớn hơn 0, tối đa 10.000 và có tối đa 2 chữ số thập phân."
    )
  if (draft.billing_unit === "day" && !Number.isInteger(quantity * 2))
    throw new UserFacingError("Ngày công phải theo bước 0,5 ngày.")
  if (
    !/^\d+$/.test(draft.unit_rate) ||
    Number(draft.unit_rate) <= 0 ||
    Number(draft.unit_rate) > 1e9
  )
    throw new UserFacingError(
      "Đơn giá / tiền thỏa thuận phải là số nguyên từ 1 đến 1.000.000.000 VND."
    )
  if (!/^\d+$/.test(draft.extra) || Number(draft.extra) > 1e12)
    throw new UserFacingError(
      "Khoản thêm phải là số nguyên từ 0 đến 1.000.000.000.000 VND."
    )
  if (draft.notes.trim().length > 1000)
    throw new UserFacingError("Ghi chú tối đa 1.000 ký tự.")
  return {
    caregiver_id: draft.caregiver_id,
    paid_on: draft.paid_on,
    billing_unit: draft.billing_unit,
    quantity,
    unit_rate: Number(draft.unit_rate),
    ...period,
    extra: Number(draft.extra),
    notes: draft.notes.trim(),
  }
}
