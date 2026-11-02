// Medication schedules — helper để ghép schedules vào medications

import type { Medication } from "@/lib/types/medication"
import type { SupabaseClient } from "../client"

// Lấy schedules và ghép vào danh sách medications
export async function attachSchedules(
  supabase: SupabaseClient,
  medications: Omit<Medication, "schedules">[]
): Promise<Medication[]> {
  if (medications.length === 0) return []

  const ids = medications.map((m) => m.id)
  const { data: schedules, error } = await supabase
    .from("medication_schedules")
    .select("*")
    .in("medication_id", ids)

  if (error) throw error

  return medications.map((med) => ({
    ...med,
    schedules: (schedules ?? []).filter((s) => s.medication_id === med.id),
  }))
}
