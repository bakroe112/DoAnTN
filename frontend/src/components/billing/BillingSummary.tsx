import { formatQuantity, formatMoney } from "@/lib/billing"
import type { PaymentSummary } from "@/lib/types/billing"
import { MetricGrid } from "@/src/components/shared/metric-grid"

export function BillingSummary({ summary }: { summary: PaymentSummary }) {
  return (
    <MetricGrid
      label="Tổng thanh toán theo bộ lọc"
      items={[
        {
          label: "Tổng đã thanh toán",
          value: formatMoney(summary.total),
          tone: "brand",
        },
        {
          label: "Số khoản thanh toán",
          value: formatQuantity(summary.payment_count),
        },
        { label: "Tiền chăm sóc", value: formatMoney(summary.care_delivery) },
        { label: "Khoản thêm", value: formatMoney(summary.extra) },
      ]}
    />
  )
}
