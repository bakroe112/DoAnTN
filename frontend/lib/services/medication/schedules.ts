//  Load immutable plan versions together with their schedule rows.

import type { Medication } from "@/lib/types/medication"
import type { SupabaseClient } from "../client"

// Lấy schedules và ghép vào danh sách medications
export async function attachSchedules(
  supabase: SupabaseClient,
  medications: Omit<
    Medication,
    "schedules" | "plans" | "condition_ids" | "condition_names"
  >[]
): Promise<Medication[]> {
  if (medications.length === 0) return []

  const ids = medications.map((m) => m.id)
  const [schedules, plans, links] = await Promise.all([
    supabase.from("medication_schedules").select("*").in("medication_id", ids),
    supabase
      .from("medication_plans")
      .select("*")
      .in("medication_id", ids)
      .order("valid_from", { ascending: false }),
    supabase
      .from("medication_condition_links")
      .select(
        "medication_id,condition_id,elderly_health_conditions(name,archived)"
      )
      .in("medication_id", ids),
  ])
  for (const result of [schedules, plans, links])
    if (result.error) throw result.error

  return medications.map((med) => ({
    ...med,
    schedules: (schedules.data ?? []).filter((s) => s.medication_id === med.id),
    plans: (plans.data ?? []).filter((p) => p.medication_id === med.id),
    condition_ids: (links.data ?? [])
      .filter((p) => p.medication_id === med.id)
      .map((p) => p.condition_id),
    condition_names: (links.data ?? [])
      .filter((p) => p.medication_id === med.id)
      .flatMap((p) => {
        const condition = p.elderly_health_conditions as unknown as {
          name: string
          archived: boolean
        } | null
        return condition
          ? [`${condition.name}${condition.archived ? " (đã lưu trữ)" : ""}`]
          : []
      }),
  }))
}
