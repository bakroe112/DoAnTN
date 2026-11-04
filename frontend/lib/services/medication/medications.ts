import type { Medication } from "@/lib/types/medication"
import { getServiceClient } from "../client"
import { attachSchedules } from "./schedules"

export async function getAllMedications(): Promise<Medication[]> {
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) throw error
  return attachSchedules(supabase, data ?? [])
}

export async function getMedicationById(
  id: string
): Promise<Medication | null> {
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const [result] = await attachSchedules(supabase, [data])
  return result ?? null
}

export async function getMedicationsByElderlyId(
  elderlyId: string
): Promise<Medication[]> {
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .eq("elderly_id", elderlyId)
    .order("created_at", { ascending: false })
  if (error) throw error
  return attachSchedules(supabase, data ?? [])
}
