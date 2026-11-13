import type { TodoReport } from "@/lib/types/dashboard"
import { ReportObjectTable } from "./ReportObjectTable"
import { TaskGroupDetails } from "./TaskGroupDetails"
import { reportNumber, reportPercent } from "./report-format"

export function TaskObjectTable({ report }: { report: TodoReport }) {
  return (
    <ReportObjectTable
      caption="Thống kê công việc theo trạng thái"
      firstColumn="Trạng thái"
      columns={["Số công việc", "Tỷ trọng", "Ưu tiên cao"]}
      search={false}
      items={report.groups}
      values={(item) => [
        reportNumber(item.tasks.length),
        reportPercent(item.tasks.length, report.recordCount),
        reportNumber(item.highPriority),
      ]}
      totals={(items) => [
        reportNumber(items.reduce((sum, item) => sum + item.tasks.length, 0)),
        reportPercent(report.recordCount, report.recordCount),
        reportNumber(items.reduce((sum, item) => sum + item.highPriority, 0)),
      ]}
      description="Công việc cá nhân trong khoảng ngày lên lịch đã chọn. Trạng thái phản ánh hiện tại."
      detail={(item) => <TaskGroupDetails group={item} />}
    />
  )
}
