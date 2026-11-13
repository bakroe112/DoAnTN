import type { MedicationReportRow } from "../../types/dashboard"

export const reportLogColumns =
  "id,medication_id,medication_name,status,occurred_at,dosage_snapshot,notes,actual_time,scheduled_time,medications!inner(elderly_id,name,elderly_profiles!inner(id,full_name,care_group_id))"

export interface JoinedMedicationRow extends MedicationReportRow {
  medications: {
    elderly_id: string
    name: string
    elderly_profiles: { id: string; full_name: string }
  }
}
export function flattenMedicationRow(
  row: JoinedMedicationRow
): MedicationReportRow {
  const { medications, ...log } = row
  return {
    ...log,
    medication_name: log.medication_name || medications?.name,
    elderly_id: medications?.elderly_id,
    elderly_name: medications?.elderly_profiles?.full_name,
  }
}
