import type { DashboardReports, ReportResource } from "@/lib/types/dashboard"
import { ReportCounters, type ReportCounter } from "./ReportCounters"
import { reportMoney, reportNumber } from "./report-format"

function available<T>(resource: ReportResource<T>): T | null {
  return resource.loading || resource.error || resource.refreshError
    ? null
    : resource.data
}
export function DashboardOverview({
  reports,
  isOwner,
}: {
  reports: DashboardReports
  isOwner: boolean
}) {
  const elders = available(reports.elders)
  const medication = available(reports.medication)
  const payments = available(reports.payments)
  const overdue = available(reports.overdue)
  const items: ReportCounter[] = []
  const personal = overdue
    ? {
        label: "Công việc cá nhân quá hạn",
        value: reportNumber(overdue.overdueAllTime),
        hint: "Toàn bộ thời gian",
      }
    : null
  if (!isOwner && personal) items.push(personal)
  if (isOwner && elders?.total)
    items.push({
      label: "Số lượng người cao tuổi",
      value: reportNumber(elders.total),
      hint: "Hiện tại",
    })
  if (medication?.recordCount)
    items.push({
      label: "Lượt ghi nhận thuốc",
      value: reportNumber(medication.totals[4]),
      hint: "Trong khoảng ngày đã chọn",
    })
  if (payments?.recordCount)
    items.push({
      label: isOwner ? "Đã thanh toán" : "Đã nhận",
      value: reportMoney(payments.totals[3]),
      hint: "Trong khoảng ngày đã chọn",
    })
  if (isOwner && personal) items.push(personal)
  if (!items.length) return null
  return (
    <div className="space-y-3" role="group" aria-label="Overview">
      <p className="text-sm font-semibold tracking-wide text-muted-foreground">
        Overview
      </p>
      <ReportCounters label="Số liệu tổng quan" items={items} />
    </div>
  )
}
