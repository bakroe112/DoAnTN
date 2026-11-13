import type { PaymentGroup } from "@/lib/types/dashboard-detail"
import { billingUnits } from "@/lib/types/billing"
import { formatReportDate } from "@/lib/dashboard/dates"
import { ReportTable } from "./ReportTable"
import { reportMoney } from "./report-format"

export function PaymentGroupDetails({ group }: { group: PaymentGroup }) {
  return (
    <ReportTable
      caption="Các khoản đã nhận"
      firstColumn="Ngày nhận"
      columns={[
        "Kỳ chăm sóc",
        "Đơn vị",
        "Số lượng",
        "Đơn giá",
        "Tiền chăm sóc",
        "Khoản thêm",
        "Tổng tiền",
        "Ghi chú",
      ]}
      rows={group.payments.map((payment) => ({
        key: payment.id,
        label: formatReportDate(payment.paid_on),
        values: [
          payment.period_start && payment.period_end
            ? `${formatReportDate(payment.period_start)} - ${formatReportDate(payment.period_end)}`
            : "Chưa cập nhật",
          payment.billing_unit
            ? billingUnits[payment.billing_unit]
            : "Chưa cập nhật",
          payment.quantity === undefined
            ? "-"
            : Number(payment.quantity).toLocaleString("vi-VN", {
                maximumFractionDigits: 2,
              }),
          payment.unit_rate === undefined
            ? "-"
            : reportMoney(Number(payment.unit_rate)),
          reportMoney(Number(payment.care_delivery)),
          reportMoney(Number(payment.extra)),
          reportMoney(Number(payment.total)),
          payment.notes || "-",
        ],
      }))}
    />
  )
}
