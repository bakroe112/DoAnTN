import type {
  DrugSummary,
  HealthMedication,
  HealthPlan,
} from "../types/dashboard-detail.ts"
import type { MedicationReportRow } from "../types/dashboard.ts"
import { treatmentStatus } from "../medication-plan.ts"
import { uniqueRows } from "./series.ts"

export const drugName = (name: string) => name.trim().replace(/\s+/g, " ")
export const drugKey = (name: string) => drugName(name).toLocaleLowerCase("vi")

export function summarizeDrugs(
  medications: HealthMedication[],
  plans: HealthPlan[],
  rows: MedicationReportRow[],
  now: Date
): DrugSummary[] {
  const groups = new Map<string, DrugSummary>()
  function group(name: string, fallback: string) {
    const id = drugKey(name) || fallback
    if (!groups.has(id))
      groups.set(id, {
        id,
        name: drugName(name) || "Thuốc chưa có tên",
        statuses: [],
        taken: 0,
        lastTaken: null,
        logs: [],
      })
    return groups.get(id)!
  }
  const medicationById = new Map(
    uniqueRows(medications).map((med) => [med.id, med])
  )
  for (const med of medicationById.values()) {
    const status = treatmentStatus(
      {
        treatment_state: med.treatment_state,
        plans: plans
          .filter((plan) => plan.medication_id === med.id)
          .sort((a, b) => Date.parse(b.valid_from) - Date.parse(a.valid_from)),
      },
      now
    )
    const item = group(med.name, med.id)
    if (!item.statuses.includes(status)) item.statuses.push(status)
  }
  for (const log of uniqueRows(rows)) {
    if (log.status !== "TAKEN") continue
    if (!Number.isFinite(Date.parse(log.occurred_at)))
      throw new Error("Lịch sử thuốc chứa thời điểm không hợp lệ.")
    const med = log.medication_id ? medicationById.get(log.medication_id) : null
    const item = group(
      log.medication_name || med?.name || "",
      log.medication_id || log.id
    )
    item.taken++
    item.logs.push(log)
    if (
      !item.lastTaken ||
      Date.parse(log.occurred_at) > Date.parse(item.lastTaken)
    )
      item.lastTaken = log.occurred_at
  }
  return [...groups.values()]
    .map((item) => ({
      ...item,
      logs: item.logs.sort(
        (a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)
      ),
    }))
    .sort((a, b) => b.taken - a.taken || a.name.localeCompare(b.name, "vi"))
}
