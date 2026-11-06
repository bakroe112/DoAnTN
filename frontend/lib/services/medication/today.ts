import type { ScheduledDose } from "@/lib/types/medication"
import {
  buildScheduledDoses,
  medicationDayBounds,
} from "@/lib/medication-doses"
import { getServiceClient } from "../client"
import { getAllMedications, getMedicationsByElderlyId } from "./medications"

export type { ScheduledDose } from "@/lib/types/medication"

export async function getTodayScheduledDoses(
  elderlyId?: string
): Promise<ScheduledDose[]> {
  const now = new Date()
  const medications = elderlyId
    ? await getMedicationsByElderlyId(elderlyId)
    : await getAllMedications()
  if (!medications.length) return []
  const { start, end } = medicationDayBounds(now)
  const { data: logs, error } = await getServiceClient()
    .from("medication_logs")
    .select("*")
    .in(
      "medication_id",
      medications.map((med) => med.id)
    )
    .eq("scheduled_time_verified", true)
    .gte("scheduled_time", start)
    .lt("scheduled_time", end)
  if (error) throw error
  return buildScheduledDoses(medications, logs ?? [], now, elderlyId)
}

export const getTodayScheduledDosesSorted = getTodayScheduledDoses
