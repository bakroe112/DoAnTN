"use client"

import { FilterRemoveIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { MedicationLog } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import { Card } from "@/src/components/ui/card"
import { MedicationStatusBadge } from "./MedicationStatusBadge"
import { EmptyState } from "@/src/components/ui/resource-state"
import {
  filterMedicationLogs,
  emptyLogFilters,
  type MedicationLogFilters,
} from "@/lib/medication-filters"

export function MedicationLogView({
  logs,
  filters = emptyLogFilters,
  onReset,
}: {
  logs: MedicationLog[]
  filters?: MedicationLogFilters
  onReset?: () => void
}) {
  const filtered = filterMedicationLogs(logs, filters)
  if (!filtered.length)
    return (
      <EmptyState
        className="py-8 text-center"
        description={
          logs.length
            ? "Không có lịch sử uống thuốc phù hợp với bộ lọc."
            : "Chưa có lịch sử uống thuốc"
        }
        action={
          logs.length > 0 &&
          onReset && (
            <IconButton
              variant="destructive"
              onClick={onReset}
              icon={FilterRemoveIcon}
              label="Xóa bộ lọc lịch sử uống thuốc"
            />
          )
        }
      />
    )
  const format = (iso: string) => {
    const { date, time } = formatMedicationDateTime(iso)
    return `${date} · ${time}`
  }
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <p role="status" className="text-sm text-muted-foreground">
        Hiển thị {filtered.length} / {logs.length} lượt ghi nhận
      </p>
      {filtered.map((log) => (
        <Card key={log.id} className="gap-2 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{log.medication_name}</h3>
            <MedicationStatusBadge status={log.status} />
          </div>
          <p>
            {log.intake_kind === "as_needed"
              ? "Dùng khi cần"
              : log.scheduled_time_verified && log.scheduled_time
                ? `Lịch uống: ${format(log.scheduled_time)}`
                : "Giờ hẹn chưa xác định (dữ liệu cũ)"}
          </p>
          <p>
            Liều:{" "}
            {log.dosage_snapshot || "Chưa lưu liều tại thời điểm ghi nhận"}
          </p>
          {log.instructions_snapshot && (
            <p className="whitespace-pre-wrap">
              Hướng dẫn: {log.instructions_snapshot}
            </p>
          )}
          {log.actual_time && (
            <p>Thời gian thực tế: {format(log.actual_time)}</p>
          )}
          {log.recorded_by && (
            <p>
              Người ghi nhận: {log.recorded_by_name || "Thành viên trước đây"}
            </p>
          )}
          {log.reason && (
            <p className="whitespace-pre-wrap">Lý do dùng: {log.reason}</p>
          )}
          {log.notes && (
            <p className="whitespace-pre-wrap text-muted-foreground">
              Ghi chú: {log.notes}
            </p>
          )}
        </Card>
      ))}
    </div>
  )
}
