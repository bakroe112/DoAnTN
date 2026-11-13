import { formatMoney, formatQuantity } from "@/lib/billing"
import { formatBillingDate } from "@/lib/billing-periods"
import { billingUnits, type CaregiverPayment } from "@/lib/types/billing"

export function PaymentCareDetails({ payment }: { payment: CaregiverPayment }) {
  const monthly = payment.billing_unit === "month"
  const unit = payment.billing_unit === "day" ? "ngày" : "giờ"
  const month = payment.period_start?.slice(0, 7).split("-").reverse().join("/")
  return (
    <div className="space-y-1">
      <p className="font-medium">{formatMoney(payment.care_delivery)}</p>
      <p className="text-xs text-muted-foreground">
        {billingUnits[payment.billing_unit]}
      </p>
      <p className="text-xs whitespace-nowrap text-muted-foreground">
        {monthly
          ? "Tiền thỏa thuận kỳ này"
          : `${formatMoney(payment.unit_rate)}/${unit} × ${formatQuantity(payment.quantity)} ${unit}`}
      </p>
      <p className="text-xs text-muted-foreground">
        {!payment.period_start || !payment.period_end
          ? "Chưa ghi nhận kỳ"
          : monthly
            ? `Tháng ${month}`
            : `${formatBillingDate(payment.period_start)} - ${formatBillingDate(payment.period_end)}`}
      </p>
    </div>
  )
}
