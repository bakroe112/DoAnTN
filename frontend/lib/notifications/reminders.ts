import { createClient } from "@/lib/supabase/browser"
import { getAllMedications } from "@/lib/services/medication/medications"
import { getMyElderlyProfiles } from "@/lib/services/care-group/elderly"
import { buildScheduledDoses } from "@/lib/medication-doses"
import type { MedicationLog, ScheduledDose } from "@/lib/types/medication"
import { isReminderDue, reminderDates, reminderUrl } from "./reminder-window"

export type ReminderGroup = {
  key: string
  elderlyName: string
  time: string
  url: string
  doses: ScheduledDose[]
}

export async function loadReminders(now: Date): Promise<ReminderGroup[]> {
  const [medications, profiles] = await Promise.all([
    getAllMedications(),
    getMyElderlyProfiles(),
  ])
  if (!medications.length) return []
  const { data, error } = await createClient()
    .from("medication_logs")
    .select("*")
    .in(
      "medication_id",
      medications.map((m) => m.id)
    )
    .eq("scheduled_time_verified", true)
    .gte("scheduled_time", new Date(+now - 300_000).toISOString())
    .lte("scheduled_time", now.toISOString())
  if (error) throw error
  const groups = new Map<string, ReminderGroup>()
  const seen = new Set<string>()
  for (const date of reminderDates(now)) {
    for (const dose of buildScheduledDoses(
      medications,
      data as MedicationLog[],
      date
    )) {
      if (!isReminderDue(dose.scheduled_time, dose.status, now)) continue
      const id = `${dose.medication_id}:${dose.scheduled_time}`
      if (seen.has(id)) continue
      seen.add(id)
      const medication = medications.find((m) => m.id === dose.medication_id)!
      if (medication.treatment_state !== "active") continue
      const elderly = profiles.find((p) => p.id === medication.elderly_id)
      //  Do not show snapshots whose group access has disappeared.
      if (medication.elderly_id && !elderly) continue
      const key = `${medication.elderly_id ?? "legacy"}:${dose.scheduled_time}`
      const group = groups.get(key) ?? {
        key,
        elderlyName: elderly?.full_name ?? "Thuốc của bạn",
        time: dose.time,
        url: reminderUrl(elderly?.care_group_id, elderly?.id),
        doses: [],
      }
      group.doses.push(dose)
      groups.set(key, group)
    }
  }
  return [...groups.values()]
}

export function notifyMedicationChanged() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event("medication-changed"))
  //  Also refresh other tabs without sharing medication data.
  try {
    localStorage.setItem("eldercare:medication-change", String(Date.now()))
  } catch {
    //  Storage is optional; this tab already received the refresh event.
  }
}
