import {
  Invoice01Icon,
  Money01Icon,
  MoneyAdd01Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"
import { formatQuantity, formatMoney } from "@/lib/billing"
import type { PaymentSummary } from "@/lib/types/billing"
import { MetricGrid } from "@/src/components/shared/metric-grid"

export function BillingSummary({
  summary,
  isOwner,
}: {
  summary: PaymentSummary
  isOwner: boolean
}) {
  return (
    <MetricGrid
      label="Tổng thanh toán theo bộ lọc"
      items={[
        {
          label: isOwner ? "Tổng đã thanh toán" : "Tổng đã nhận",
          value: formatMoney(summary.total),
          icon: Wallet01Icon,
          tone: "brand",
        },
        {
          label: "Số khoản thanh toán",
          value: formatQuantity(summary.payment_count),
          icon: Invoice01Icon,
        },
        {
          label: "Tiền chăm sóc",
          value: formatMoney(summary.care_delivery),
          icon: Money01Icon,
        },
        {
          label: "Khoản thêm",
          value: formatMoney(summary.extra),
          icon: MoneyAdd01Icon,
        },
      ]}
    />
  )
}
