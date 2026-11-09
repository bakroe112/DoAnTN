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
    .order("occurred_at", { ascending: false })

  if (error) throw error

  // Loại bỏ field join thừa trước khi return
  return attachRecorders(
    (data ?? []).map((row) => {
      const log = { ...row }
      delete log.medications
      return log as MedicationLog
    })
  )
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
    .order("occurred_at", { ascending: false })

  if (error) throw error

  return attachRecorders(
    (data ?? []).map((row) => {
      const log = { ...row }
      delete log.medications
      return log as MedicationLog
    })
  )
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
    .order("occurred_at", { ascending: false })

  if (error) throw error
  return attachRecorders(data ?? [])
}

async function attachRecorders(logs: MedicationLog[]) {
  const ids = [
    ...new Set(
      logs.flatMap((log) => (log.recorded_by ? [log.recorded_by] : []))
    ),
  ]
  if (!ids.length) return logs
  const { data, error } = await getServiceClient()
    .from("profiles")
    .select("id,full_name")
    .in("id", ids)
  if (error) throw error
  return logs.map((log) => ({
    ...log,
    recorded_by_name: data?.find((p) => p.id === log.recorded_by)?.full_name,
  }))
}
