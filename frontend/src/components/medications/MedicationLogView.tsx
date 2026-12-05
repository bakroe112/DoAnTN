"use client"

import {
  Clock01Icon,
  FilterRemoveIcon,
  Medicine02Icon,
} from "@hugeicons/core-free-icons"
import { useId, useState } from "react"
import { IconButton } from "@/src/components/ui/icon-button"
import type { MedicationLog } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import { IconTile } from "@/src/components/shared/icon-tile"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import { MedicationStatusBadge } from "./MedicationStatusBadge"
import { EmptyState } from "@/src/components/ui/resource-state"
import {
  filterMedicationLogs,
  emptyLogFilters,
  type MedicationLogFilters,
} from "@/lib/medication-filters"
import styles from "./medication-card.module.css"

function formatLogTime(iso: string) {
  const { date, time } = formatMedicationDateTime(iso)
  return `${date} · ${time}`
}

function MedicationLogDetails({ log, id }: { log: MedicationLog; id: string }) {
  const schedule =
    log.intake_kind === "as_needed"
      ? "Dùng khi cần"
      : log.scheduled_time_verified && log.scheduled_time
        ? formatLogTime(log.scheduled_time)
        : "Giờ hẹn chưa xác định (dữ liệu cũ)"
  const extra = [
    ...(log.instructions_snapshot
      ? [{ label: "Hướng dẫn", value: log.instructions_snapshot }]
      : []),
    ...(log.reason ? [{ label: "Lý do dùng", value: log.reason }] : []),
    ...(log.notes ? [{ label: "Ghi chú", value: log.notes }] : []),
  ]

  return (
    <Card
      id={id}
      role="region"
      aria-labelledby={`${id}-title`}
      className="overflow-hidden rounded-lg rounded-ee-2xl"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b bg-brand-soft/45 px-4 py-3">
        <h4
          id={`${id}-title`}
          className="min-w-0 text-lg font-semibold wrap-anywhere text-brand-ink"
        >
          {log.medication_name}
        </h4>
        <MedicationStatusBadge status={log.status} />
      </header>
      <div className="space-y-4 p-4">
        <DetailsList
          className="sm:grid-cols-1 @min-[31rem]/log-details:grid-cols-2"
          items={[
            { label: "Lịch uống", value: schedule, numeric: true },
            {
              label: "Liều đã lưu",
              value: log.dosage_snapshot || "Chưa lưu tại thời điểm ghi nhận",
              numeric: true,
            },
            {
              label: "Thời gian thực tế",
              value: log.actual_time
                ? formatLogTime(log.actual_time)
                : "Chưa ghi nhận",
              numeric: true,
            },
            {
              label: "Thời điểm ghi nhận",
              value: formatLogTime(log.created_at),
              numeric: true,
            },
            {
              label: "Người ghi nhận",
              value: log.recorded_by
                ? log.recorded_by_name || "Thành viên trước đây"
                : null,
            },
          ]}
        />
        {extra.length > 0 && (
          <DetailsList layout="list" className="border-t pt-4" items={extra} />
        )}
      </div>
    </Card>
  )
}

export function MedicationLogView({
  logs,
  filters = emptyLogFilters,
  onReset,
}: {
  logs: MedicationLog[]
  filters?: MedicationLogFilters
  onReset?: () => void
}) {
  const [selectedId, setSelectedId] = useState<string>()
  const id = useId()
  const filtered = filterMedicationLogs(logs, filters)
  const selected = filtered.find((log) => log.id === selectedId) ?? filtered[0]
  const detailId = `${id}-details`

  return (
    <ProfilePanel
      title="Lịch sử uống thuốc"
      icon={Clock01Icon}
      className={styles.panel}
      bodyClassName="@container/log-history"
    >
      {selected ? (
        <div className="grid items-start gap-4 @min-[38rem]/log-history:grid-cols-[minmax(14rem,2fr)_minmax(0,3fr)]">
          <fieldset className="min-w-0">
            <legend className="sr-only">Chọn lần ghi nhận</legend>
            <p
              role="status"
              className="text-meta mb-2 text-muted-foreground tabular-nums"
            >
              Hiển thị {filtered.length} / {logs.length} lượt ghi nhận
            </p>
            <div className="max-h-52 space-y-2 overflow-y-auto overscroll-contain rounded-lg bg-surface-secondary p-2 @min-[38rem]/log-history:max-h-[32rem]">
              {filtered.map((log) => {
                const time =
                  (log.scheduled_time_verified && log.scheduled_time) ||
                  log.actual_time ||
                  log.created_at
                return (
                  <label key={log.id} className="relative block cursor-pointer">
                    <input
                      type="radio"
                      name={id}
                      checked={selected.id === log.id}
                      onChange={() => setSelectedId(log.id)}
                      aria-controls={detailId}
                      className="peer sr-only"
                    />
                    <span className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-card p-2.5 peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-brand-ink hover:bg-brand-soft/65">
                      <IconTile
                        icon={Medicine02Icon}
                        className="size-8 [&_svg]:size-4"
                      />
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block text-sm font-semibold wrap-anywhere">
                          {log.medication_name}
                        </span>
                        <time
                          dateTime={time}
                          className="text-meta block text-muted-foreground tabular-nums"
                        >
                          {formatLogTime(time)}
                        </time>
                        <MedicationStatusBadge status={log.status} />
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="@container/log-details min-w-0">
            <MedicationLogDetails log={selected} id={detailId} />
          </div>
        </div>
      ) : (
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
      )}
    </ProfilePanel>
  )
}
