import type { DailyReport, ReportRange } from "@/lib/types/dashboard"
import {
  addDays,
  formatReportDate,
  reportGrouping,
} from "@/lib/dashboard/dates"
import { groupDailyRows } from "@/lib/dashboard/series"
import { ReportChart } from "./ReportChart"

export function ReportTimeChart({
  title,
  report,
  range,
  labels,
  indices,
  money,
}: {
  title: string
  report: DailyReport
  range: ReportRange
  labels: string[]
  indices: number[]
  money?: boolean
}) {
  const buckets = groupDailyRows(report.daily, range)
  const grouping = reportGrouping(range)
  const unit = { day: "ngày", week: "tuần", month: "tháng" }[grouping]
  const ranges = buckets.map(
    (bucket) =>
      `${formatReportDate(bucket.from)} - ${formatReportDate(addDays(bucket.until, -1))}`
  )
  return (
    <ReportChart
      title={`${title} theo ${unit}`}
      kind="bar"
      money={money}
      labels={buckets.map((bucket) =>
        grouping === "month"
          ? bucket.from.slice(0, 7).split("-").reverse().join("/")
          : formatReportDate(bucket.from)
      )}
      ranges={ranges}
      series={indices.map((index) => ({
        label: labels[index],
        values: buckets.map((bucket) => bucket.values[index]),
      }))}
    />
  )
}
