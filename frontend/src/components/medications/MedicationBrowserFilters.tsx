import { FilterRemoveIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { Medication } from "@/lib/types/medication"
import type {
  MedicationListFilters,
  MedicationLogFilters,
} from "@/lib/medication-filters"
import {
  MedicationListFilterFields,
  MedicationLogFilterFields,
} from "./MedicationFilterFields"

interface Props {
  id: string
  tab: "list" | "logs"
  listFilters: MedicationListFilters
  logFilters: MedicationLogFilters
  onListChange: (value: MedicationListFilters) => void
  onLogChange: (value: MedicationLogFilters) => void
  medications: Medication[]
  onReset: () => void
}

export function MedicationBrowserFilters(props: Props) {
  const { id, tab, listFilters, logFilters, medications, onReset } = props
  const label = tab === "list" ? "danh sách thuốc" : "lịch sử uống thuốc"
  const invalidRange =
    tab === "logs" &&
    logFilters.from &&
    logFilters.to &&
    logFilters.from > logFilters.to
  return (
    <section
      id={id}
      aria-label={`Bộ lọc ${label}`}
      className="space-y-3 rounded-xl border border-primary/20 bg-primary/10 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Bộ lọc {label}</h2>
        <IconButton
          type="button"
          variant="destructive"
          onClick={onReset}
          icon={FilterRemoveIcon}
          label={
            tab === "list" ? "Xóa bộ lọc thuốc" : "Xóa bộ lọc lịch sử uống thuốc"
          }
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tab === "list" ? (
          <MedicationListFilterFields
            value={listFilters}
            onChange={props.onListChange}
            medications={medications}
          />
        ) : (
          <MedicationLogFilterFields
            value={logFilters}
            onChange={props.onLogChange}
          />
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {tab === "list"
          ? "Giai đoạn và nhóm lịch uống theo ngày đã chọn, mặc định là hôm nay. Ngày được đối chiếu với kế hoạch hiện tại."
          : "Lọc theo ngày hẹn uống. Thuốc dùng khi cần và dữ liệu cũ theo ngày thực tế hoặc ngày ghi nhận (giờ Việt Nam)."}
      </p>
      {invalidRange && (
        <p role="alert" className="text-sm text-destructive">
          Ngày kết thúc phải từ ngày bắt đầu trở đi.
        </p>
      )}
    </section>
  )
}
