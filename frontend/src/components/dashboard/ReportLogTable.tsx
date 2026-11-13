import type { MedicationReportRow } from "@/lib/types/dashboard"
import { ReportTable } from "./ReportTable"

export function reportDateTime(value?: string | null) {
  return value
    ? new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Bangkok",
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "-"
}
export function ReportLogTable({
  logs,
  caption = "Lịch sử ghi nhận dùng thuốc",
}: {
  logs: MedicationReportRow[]
  caption?: string
}) {
  return (
    <ReportTable
      caption={caption}
      firstColumn="Thời điểm (UTC+7)"
      columns={["Thuốc", "Trạng thái", "Liều đã lưu", "Ghi chú"]}
      rows={logs.map((log) => ({
        key: log.id,
        label: reportDateTime(log.occurred_at),
        values: [
          log.medication_name || "Chưa có tên",
          <span
            key="status"
            className={
              log.status === "TAKEN"
                ? "font-medium text-emerald-700 dark:text-emerald-400"
                : log.status === "MISSED" || log.status === "SKIPPED"
                  ? "font-medium text-destructive"
                  : "text-muted-foreground"
            }
          >
            {log.status}
          </span>,
          log.dosage_snapshot || "Chưa lưu liều",
          log.notes || "-",
        ],
      }))}
    />
  )
}
