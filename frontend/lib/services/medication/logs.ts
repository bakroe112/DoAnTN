// CRUD cho bảng medication_logs

import type { MedicationLog } from "@/lib/types/medication"
import { getServiceClient } from "../client"

// Lấy tất cả logs của user, sắp xếp mới nhất trước
// Join với medications để RLS lọc đúng theo user hiện tại
export async function getAllLogs(): Promise<MedicationLog[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("medication_logs")
    .select(
      `
      *,
      medications!inner(user_id)
    `
    )
    .order("scheduled_time", { ascending: false })

  if (error) throw error

  // Loại bỏ field join thừa trước khi return
  return (data ?? []).map((row) => {
    const log = { ...row }
    delete log.medications
    return log as MedicationLog
  })
}

// Lấy logs theo elderly_id (group-based access qua medications.elderly_id)
export async function getLogsByElderlyId(
  elderlyId: string
): Promise<MedicationLog[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("medication_logs")
    .select(
      `
      *,
      medications!inner(elderly_id)
    `
    )
    .eq("medications.elderly_id", elderlyId)
    .order("scheduled_time", { ascending: false })

  if (error) throw error

  return (data ?? []).map((row) => {
    const log = { ...row }
    delete log.medications
    return log as MedicationLog
  })
}

// Lấy logs theo medication_id
export async function getLogsByMedicationId(
  medicationId: string
): Promise<MedicationLog[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("medication_logs")
    .select("*")
    .eq("medication_id", medicationId)
    .order("scheduled_time", { ascending: false })

  if (error) throw error
  return data ?? []
}
