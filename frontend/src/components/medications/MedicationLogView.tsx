"use client"

import { FilterRemoveIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { MedicationLog } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import { PageHeader } from "@/src/components/ui/page-header"
import { Disclosure } from "@/src/components/shared/disclosure"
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
              variant="outline"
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
    <Card className="p-4 sm:p-5">
      <PageHeader as="h3" title="Lịch sử uống thuốc" />
      <p
        role="status"
        className="mt-1 mb-3 text-sm text-muted-foreground tabular-nums"
      >
        Hiển thị {filtered.length} / {logs.length} lượt ghi nhận
      </p>
      <ul className="divide-y border-t">
        {filtered.map((log) => {
          const schedule =
            log.intake_kind === "as_needed"
              ? "Dùng khi cần"
              : log.scheduled_time_verified && log.scheduled_time
                ? format(log.scheduled_time)
                : "Giờ hẹn chưa xác định (dữ liệu cũ)"
          const extra = [
            ...(log.recorded_by
              ? [
                  {
                    label: "Người ghi nhận",
                    value: log.recorded_by_name || "Thành viên trước đây",
                  },
                ]
              : []),
            ...(log.instructions_snapshot
              ? [{ label: "Hướng dẫn", value: log.instructions_snapshot }]
              : []),
            ...(log.reason ? [{ label: "Lý do dùng", value: log.reason }] : []),
            ...(log.notes ? [{ label: "Ghi chú", value: log.notes }] : []),
          ]
          return (
            <li key={log.id} className="space-y-2 py-4">
              <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                <h4 className="font-semibold wrap-anywhere">
                  {log.medication_name}
                </h4>
                <DetailsList
                  className="gap-3 xl:grid-cols-3"
                  items={[
                    { label: "Lịch uống", value: schedule, numeric: true },
                    {
                      label: "Liều đã lưu",
                      value:
                        log.dosage_snapshot ||
                        "Chưa lưu tại thời điểm ghi nhận",
                      numeric: true,
                    },
                    {
                      label: "Thời gian thực tế",
                      value: log.actual_time
                        ? format(log.actual_time)
                        : "Chưa ghi nhận",
                      numeric: true,
                    },
                  ]}
                />
                <MedicationStatusBadge status={log.status} />
              </div>
              {extra.length > 0 && (
                <Disclosure
                  label="Chi tiết lần ghi nhận"
                  className="rounded-lg bg-surface-secondary px-3 pb-1"
                >
                  <DetailsList items={extra} className="pb-3" />
                </Disclosure>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
