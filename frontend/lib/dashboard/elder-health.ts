import type {
  ElderHealthData,
  ElderHealthSummary,
} from "../types/dashboard-detail.ts"
import type { ElderReportRow } from "../types/dashboard.ts"
import { summarizeDrugs } from "./drugs.ts"
import { uniqueRows } from "./series.ts"

export function summarizeElderHealth(
  rows: ElderReportRow[],
  data: ElderHealthData,
  now: Date
): ElderHealthSummary[] {
  const profiles = new Map(
    data.profiles.map((profile) => [profile.elderly_id, profile])
  )
  const medications = uniqueRows(data.medications)
  const medicationOwners = new Map(
    medications.map((med) => [med.id, med.elderly_id])
  )
  const logs = uniqueRows(data.logs)
  const conditions = uniqueRows(data.conditions).filter(
    (item) => !item.archived
  )
  return uniqueRows(rows)
    .map((person) => {
      const profile = profiles.get(person.id)
      const allergyStatus = profile?.allergy_status ?? "unknown"
      const allergies =
        allergyStatus === "known" ? (profile?.allergies ?? []) : []
      const diseases = conditions.filter(
        (item) => item.elderly_id === person.id
      )
      const drugs = summarizeDrugs(
        medications.filter((med) => med.elderly_id === person.id),
        data.plans,
        logs.filter(
          (log) =>
            (log.elderly_id ||
              medicationOwners.get(log.medication_id ?? "")) === person.id
        ),
        now
      )
      return {
        id: person.id,
        name: person.full_name || "Người cao tuổi chưa có tên",
        allergyStatus,
        allergies,
        allergyCount: allergyStatus === "unknown" ? null : allergies.length,
        conditions: diseases,
        conditionCount: diseases.length || null,
        activeDrugs: drugs.filter((drug) => drug.statuses.includes("active"))
          .length,
        takenDrugs: drugs.filter((drug) => drug.taken > 0).length,
        takenCount: drugs.reduce((sum, drug) => sum + drug.taken, 0),
        drugs,
      }
    })
    .sort(
      (a, b) => a.name.localeCompare(b.name, "vi") || a.id.localeCompare(b.id)
    )
}
