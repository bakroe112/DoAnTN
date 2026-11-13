import type { MedicationReport } from "@/lib/types/dashboard"
import { ReportObjectTable } from "./ReportObjectTable"
import { MedicationGroupDetails } from "./MedicationGroupDetails"
import { reportNumber } from "./report-format"

export function MedicationObjectTable({
  report,
}: {
  report: MedicationReport
}) {
  return (
    <ReportObjectTable
      caption="Thống kê dùng thuốc theo người cao tuổi"
      firstColumn="Người cao tuổi"
      columns={["Tổng lượt", "Taken", "Skipped", "Missed", "Pending"]}
      items={report.groups}
      values={(item) =>
        [4, 0, 1, 2, 3].map((index) => reportNumber(item.values[index]))
      }
      totals={(items) =>
        [4, 0, 1, 2, 3].map((index) =>
          reportNumber(items.reduce((sum, item) => sum + item.values[index], 0))
        )
      }
      description="Các lượt ghi nhận trong khoảng ngày đã chọn (UTC+7)."
      detail={(item) => <MedicationGroupDetails group={item} />}
    />
  )
}
