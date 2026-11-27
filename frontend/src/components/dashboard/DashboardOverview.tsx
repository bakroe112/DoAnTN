import type { DashboardReports, ReportResource } from "@/lib/types/dashboard"
import {
  Alert02Icon,
  Invoice01Icon,
  Medicine02Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons"
import { MetricGrid, type Metric } from "@/src/components/shared/metric-grid"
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
  const items: Metric[] = []
  const personal: Metric | null = overdue
    ? {
        label: "Công việc cá nhân quá hạn",
        value: reportNumber(overdue.overdueAllTime),
        hint: "Toàn bộ thời gian",
        icon: Alert02Icon,
        tone: overdue.overdueAllTime > 0 ? "warning" : "neutral",
      }
    : null
  if (!isOwner && personal) items.push(personal)
  if (isOwner && elders?.total)
    items.push({
      label: "Số lượng người cao tuổi",
      value: reportNumber(elders.total),
      hint: "Hiện tại",
      icon: UserMultipleIcon,
      tone: "brand",
    })
  if (medication?.recordCount)
    items.push({
      label: "Lượt ghi nhận thuốc",
      value: reportNumber(medication.totals[4]),
      hint: "Trong khoảng ngày đã chọn",
      icon: Medicine02Icon,
      tone: "info",
    })
  if (payments?.recordCount)
    items.push({
      label: isOwner ? "Đã thanh toán" : "Đã nhận",
      value: reportMoney(payments.totals[3]),
      hint: "Trong khoảng ngày đã chọn",
      icon: Invoice01Icon,
      tone: "success",
    })
  if (isOwner && personal) items.push(personal)
  if (!items.length) return null
  return <MetricGrid label="Số liệu tổng quan" items={items} />
}
