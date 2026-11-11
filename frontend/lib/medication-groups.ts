import type { Medication, TreatmentStatus } from "./types/medication.ts"
import { treatmentLabels, treatmentStatus } from "./medication-plan.ts"
import { medicationPhaseOn } from "./medication-filters.ts"

export type MedicationGrouping = "status" | "schedule"

const statusOrder: TreatmentStatus[] = [
  "active",
  "upcoming",
  "between_phases",
  "paused",
  "completed",
  "stopped",
]
const days = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]
const dayLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]

function scheduleGroup(med: Medication, date: string) {
  if (med.use_mode === "as_needed")
    return { key: "as_needed", label: "Dùng khi cần" }
  const phase = medicationPhaseOn(med, date)
  if (!phase?.schedules.length)
    return {
      key: "no_schedule",
      label: "Không có lịch trong giai đoạn đang xem",
    }
  const slots = new Map<string, Set<string>>()
  for (const slot of phase.schedules) {
    const time = slot.time.slice(0, 5)
    const weekdays = slots.get(time) ?? new Set<string>()
    slot.days.forEach((day) => weekdays.add(day))
    slots.set(time, weekdays)
  }
  const schedule = [...slots]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, weekdays]) => {
      const indexes = days.flatMap((day, index) =>
        weekdays.has(day) ? [index] : []
      )
      return { time, indexes }
    })
  return {
    key: JSON.stringify(schedule),
    label: schedule
      .map(
        ({ time, indexes }) =>
          `${time} · ${
            indexes.length === 7
              ? "Hằng ngày"
              : indexes.map((index) => dayLabels[index]).join(", ")
          }`
      )
      .join(" / "),
  }
}

export function groupMedications(
  medications: Medication[],
  grouping: MedicationGrouping,
  now: Date,
  date: string
) {
  const groups = new Map<
    string,
    { key: string; label: string; medications: Medication[] }
  >()
  for (const med of medications) {
    const status = treatmentStatus(med, now)
    const group =
      grouping === "status"
        ? { key: status, label: treatmentLabels[status] }
        : scheduleGroup(med, date)
    if (!groups.has(group.key))
      groups.set(group.key, { ...group, medications: [] })
    groups.get(group.key)!.medications.push(med)
  }
  const result = [...groups.values()]
  return grouping === "status"
    ? result.sort(
        (a, b) =>
          statusOrder.indexOf(a.key as TreatmentStatus) -
          statusOrder.indexOf(b.key as TreatmentStatus)
      )
    : result.sort((a, b) => a.label.localeCompare(b.label, "vi"))
}
