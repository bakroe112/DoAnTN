import { FilterRemoveIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { Medication, ScheduledDose } from "@/lib/types/medication"
import {
  filterMedications,
  type MedicationListFilters,
} from "@/lib/medication-filters"
import {
  groupMedications,
  type MedicationGrouping,
} from "@/lib/medication-groups"
import { localDateKey } from "@/lib/medication-plan"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Badge } from "@/src/components/ui/badge"
import { MedicationCard } from "./MedicationCard"
import { EmptyState } from "@/src/components/ui/resource-state"

interface Props {
  medications: Medication[]
  doses: ScheduledDose[]
  now: Date
  filters: MedicationListFilters
  onReset: () => void
  grouping: MedicationGrouping
  onGroupingChange: (grouping: MedicationGrouping) => void
  canManage: boolean
  onEdit: (medication: Medication) => void
  onDelete: (medication: Medication) => void
  onRecord: (dose: ScheduledDose) => void
  onRecordPrn: (medication: Medication) => void
  onChanged: () => Promise<void>
}

export function MedicationList({
  medications,
  doses,
  now,
  filters,
  onReset,
  grouping,
  onGroupingChange,
  canManage,
  onEdit,
  onDelete,
  onRecord,
  onRecordPrn,
  onChanged,
}: Props) {
  const filtered = filterMedications(medications, filters, now)
  const groups = groupMedications(
    filtered,
    grouping,
    now,
    filters.date || localDateKey(now)
  )
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          Hiển thị {filtered.length} / {medications.length} thuốc
        </p>
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 font-medium">Nhóm theo</span>
          <NativeSelect
            aria-label="Nhóm theo"
            className="w-auto"
            value={grouping}
            onChange={(e) =>
              onGroupingChange(e.target.value as MedicationGrouping)
            }
          >
            <option value="status">Trạng thái</option>
            <option value="schedule">Lịch uống</option>
          </NativeSelect>
        </label>
      </div>
      {filtered.length ? (
        groups.map((group) => (
          <section
            key={group.key}
            aria-label={group.label}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 border-b pb-3">
              <h2 className="min-w-0 text-lg font-semibold break-words">
                {group.label}
              </h2>
              <Badge variant="secondary">
                {group.medications.length} thuốc
              </Badge>
            </div>
            <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
              {group.medications.map((medication) => (
                <MedicationCard
                  key={medication.id}
                  medication={medication}
                  doses={doses.filter(
                    (dose) => dose.medication_id === medication.id
                  )}
                  now={now}
                  canManage={canManage}
                  onEdit={onEdit}
                  onDelete={() => onDelete(medication)}
                  onRecord={onRecord}
                  onRecordPrn={onRecordPrn}
                  onChanged={onChanged}
                />
              ))}
            </div>
          </section>
        ))
      ) : (
        <EmptyState
          className="py-12 text-center"
          description={
            medications.length
              ? "Không có thuốc phù hợp với bộ lọc."
              : "Người cao tuổi này chưa có thuốc."
          }
          action={
            medications.length > 0 && (
              <IconButton
                variant="destructive"
                onClick={onReset}
                icon={FilterRemoveIcon}
                label="Xóa bộ lọc thuốc"
              />
            )
          }
        />
      )}
    </div>
  )
}
