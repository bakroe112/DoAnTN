import type {
  Medication,
  MedicationLog,
  MedicationStatus,
  TreatmentStatus,
} from "./types/medication.ts"
import { medicationDateKey } from "./medication-doses.ts"
import { localDateKey, phaseAt, treatmentStatus } from "./medication-plan.ts"

export interface MedicationListFilters {
  search: string
  status: "all" | TreatmentStatus
  date: string
  phase: string
  useMode: "all" | Medication["use_mode"]
}

export interface MedicationLogFilters {
  search: string
  status: "all" | MedicationStatus
  from: string
  to: string
  intakeKind: "all" | MedicationLog["intake_kind"]
}

export const emptyListFilters: MedicationListFilters = {
  search: "",
  status: "all",
  date: "",
  phase: "all",
  useMode: "all",
}

export const emptyLogFilters: MedicationLogFilters = {
  search: "",
  status: "all",
  from: "",
  to: "",
  intakeKind: "all",
}

export const medicationStatusLabels: Record<MedicationStatus, string> = {
  TAKEN: "Đã uống",
  PENDING: "Chưa ghi nhận",
  SKIPPED: "Đã bỏ qua",
  MISSED: "Đã bỏ lỡ",
}

export function currentMedicationPlan(med: Medication) {
  return med.plans.find((plan) => !plan.valid_until)
}

export function medicationPhaseOn(med: Medication, date: string) {
  return phaseAt(currentMedicationPlan(med), date)
}

function matchesName(name: string, search: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLocaleLowerCase("vi-VN")
      .trim()
  return normalize(name).includes(normalize(search))
}

export function filterMedications(
  medications: Medication[],
  filters: MedicationListFilters,
  now: Date
) {
  const date = filters.date || localDateKey(now)
  return medications.filter((med) => {
    if (!matchesName(med.name, filters.search)) return false
    if (
      filters.status !== "all" &&
      treatmentStatus(med, now) !== filters.status
    )
      return false
    if (filters.useMode !== "all" && med.use_mode !== filters.useMode)
      return false
    const phase = medicationPhaseOn(med, date)
    if (filters.date && !phase) return false
    return (
      filters.phase === "all" ||
      (!!phase &&
        currentMedicationPlan(med)!.phases.indexOf(phase) + 1 ===
          Number(filters.phase))
    )
  })
}

export function medicationLogDate(log: MedicationLog) {
  const instant =
    log.scheduled_time_verified && log.scheduled_time
      ? log.scheduled_time
      : log.actual_time || log.created_at
  return medicationDateKey(new Date(instant))
}

export function filterMedicationLogs(
  logs: MedicationLog[],
  filters: MedicationLogFilters
) {
  return logs.filter((log) => {
    if (!matchesName(log.medication_name, filters.search)) return false
    if (filters.status !== "all" && log.status !== filters.status) return false
    if (filters.intakeKind !== "all" && log.intake_kind !== filters.intakeKind)
      return false
    const date = medicationLogDate(log)
    return (
      (!filters.from || date >= filters.from) &&
      (!filters.to || date <= filters.to)
    )
  })
}
