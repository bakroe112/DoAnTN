import type { Medication } from "@/lib/types/medication"
import {
  currentMedicationPlan,
  medicationStatusLabels,
  type MedicationListFilters,
  type MedicationLogFilters,
} from "@/lib/medication-filters"
import { treatmentLabels } from "@/lib/medication-plan"
import { FormField } from "@/src/components/ui/form-field"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Input } from "@/src/components/ui/input"

export function MedicationListFilterFields({
  value,
  onChange,
  medications,
}: {
  value: MedicationListFilters
  onChange: (filters: MedicationListFilters) => void
  medications: Medication[]
}) {
  const phaseCount = Math.max(
    0,
    ...medications.map((med) => currentMedicationPlan(med)?.phases.length ?? 0)
  )
  return (
    <>
      <FormField label="Trạng thái hiện tại">
        <NativeSelect
          aria-label="Trạng thái hiện tại"
          value={value.status}
          onChange={(e) =>
            onChange({
              ...value,
              status: e.target.value as MedicationListFilters["status"],
            })
          }
        >
          <option value="all">Tất cả trạng thái</option>
          {Object.entries(treatmentLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Ngày trong kế hoạch">
        <Input
          type="date"
          className="bg-background"
          value={value.date}
          onChange={(e) => onChange({ ...value, date: e.target.value })}
        />
      </FormField>
      <FormField label="Giai đoạn">
        <NativeSelect
          aria-label="Giai đoạn"
          value={value.phase}
          onChange={(e) => onChange({ ...value, phase: e.target.value })}
        >
          <option value="all">Tất cả giai đoạn</option>
          {Array.from({ length: phaseCount }, (_, i) => (
            <option key={i} value={String(i + 1)}>
              Giai đoạn {i + 1}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Cách dùng thuốc">
        <NativeSelect
          aria-label="Cách dùng thuốc"
          value={value.useMode}
          onChange={(e) =>
            onChange({
              ...value,
              useMode: e.target.value as MedicationListFilters["useMode"],
            })
          }
        >
          <option value="all">Tất cả cách dùng</option>
          <option value="scheduled">Theo lịch cố định</option>
          <option value="as_needed">Dùng khi cần</option>
        </NativeSelect>
      </FormField>
    </>
  )
}

export function MedicationLogFilterFields({
  value,
  onChange,
}: {
  value: MedicationLogFilters
  onChange: (filters: MedicationLogFilters) => void
}) {
  return (
    <>
      <FormField label="Trạng thái ghi nhận">
        <NativeSelect
          aria-label="Trạng thái ghi nhận"
          value={value.status}
          onChange={(e) =>
            onChange({
              ...value,
              status: e.target.value as MedicationLogFilters["status"],
            })
          }
        >
          <option value="all">Tất cả trạng thái</option>
          {Object.entries(medicationStatusLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Từ ngày">
        <Input
          type="date"
          className="bg-background"
          value={value.from}
          max={value.to || undefined}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
        />
      </FormField>
      <FormField label="Đến ngày">
        <Input
          type="date"
          className="bg-background"
          value={value.to}
          min={value.from || undefined}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
        />
      </FormField>
      <FormField label="Cách dùng thuốc">
        <NativeSelect
          aria-label="Cách dùng thuốc"
          value={value.intakeKind}
          onChange={(e) =>
            onChange({
              ...value,
              intakeKind: e.target.value as MedicationLogFilters["intakeKind"],
            })
          }
        >
          <option value="all">Tất cả cách dùng</option>
          <option value="scheduled">Theo lịch cố định</option>
          <option value="as_needed">Dùng khi cần</option>
          <option value="legacy">Dữ liệu cũ</option>
        </NativeSelect>
      </FormField>
    </>
  )
}
