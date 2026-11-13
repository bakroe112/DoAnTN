import { formatQuantity, formatMoney } from "@/lib/billing"
import type { PaymentSummary } from "@/lib/types/billing"
import { Card } from "@/src/components/ui/card"

export function BillingSummary({ summary }: { summary: PaymentSummary }) {
  return (
    <dl
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Tổng thanh toán theo bộ lọc"
    >
      {[
        ["Số khoản thanh toán", formatQuantity(summary.payment_count)],
        ["Care delivery", formatMoney(summary.care_delivery)],
        ["Extra", formatMoney(summary.extra)],
        ["Total đã thanh toán", formatMoney(summary.total)],
      ].map(([label, value]) => (
        <Card key={label} className="space-y-2 p-5">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{value}</dd>
        </Card>
      ))}
    </dl>
  )
}
