import type { PaymentReport } from "@/lib/types/dashboard"
import type { PaymentGroup } from "@/lib/types/dashboard-detail"
import type { BillingUnit } from "@/lib/types/billing"
import { ReportObjectTable } from "./ReportObjectTable"
import { PaymentGroupDetails } from "./PaymentGroupDetails"
import { reportMoney, reportNumber } from "./report-format"

export const reportWork = (value: number | null) =>
  value === null
    ? "-"
    : value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })
function workTotal(items: PaymentGroup[], unit: BillingUnit) {
  return items.some((item) => item.work[unit] === null)
    ? null
    : items.reduce((sum, item) => sum + Math.round(item.work[unit]! * 100), 0) /
        100
}
export function PaymentObjectTable({ report }: { report: PaymentReport }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Công đã ghi nhận thanh toán trong khoảng ngày thanh toán đã chọn. Giờ,
        ngày và tháng được cộng riêng, không quy đổi đơn vị.
      </p>
      <ReportObjectTable
        caption="Thống kê thanh toán theo người nhận"
        firstColumn="Người nhận"
        columns={[
          "Số lần nhận",
          "Tổng đã nhận",
          "Giờ công",
          "Ngày công",
          "Tháng công",
        ]}
        items={report.groups}
        values={(item) => [
          reportNumber(item.count),
          reportMoney(item.total),
          reportWork(item.work.hour),
          reportWork(item.work.day),
          reportWork(item.work.month),
        ]}
        totals={(items) => [
          reportNumber(items.reduce((sum, item) => sum + item.count, 0)),
          reportMoney(items.reduce((sum, item) => sum + item.total, 0)),
          ...(["hour", "day", "month"] as const).map((unit) =>
            reportWork(workTotal(items, unit))
          ),
        ]}
        description="Các khoản đã nhận và khối lượng công đã thanh toán trong khoảng ngày thanh toán đã chọn."
        detail={(item) => <PaymentGroupDetails group={item} />}
      />
    </div>
  )
}
