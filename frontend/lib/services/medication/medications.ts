// CRUD cho bảng medications

import type {
  Medication,
  MedicationStatus,
  CreateMedicationPayload,
  UpdateMedicationPayload,
} from "@/lib/types/medication"
import { getServiceClient } from "../client"
import { attachSchedules } from "./schedules"

// Lấy tất cả thuốc của user đang đăng nhập
export async function getAllMedications(): Promise<Medication[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw error

  return attachSchedules(supabase, data ?? [])
}

// Lấy thuốc theo ID
export async function getMedicationById(id: string): Promise<Medication | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("medications")
    .select("*")
    .eq("id", id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null // not found
    throw error
  }

  const [result] = await attachSchedules(supabase, [data])
  return result ?? null
}

// Tạo thuốc mới + schedules
export async function createMedication(
  payload: CreateMedicationPayload
): Promise<Medication> {
  const supabase = getServiceClient()

  // Lấy user hiện tại — bắt buộc để thỏa RLS policy (user_id = auth.uid())
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error("Người dùng chưa đăng nhập")

  const { data: med, error: medError } = await supabase
    .from("medications")
    .insert({
      user_id: user.id,
      name: payload.name,
      dosage: payload.dosage,
      instructions: payload.instructions,
      status: payload.status,
    })
    .select()
    .single()

  if (medError) throw medError

  if (payload.schedules.length > 0) {
    const { error: schedError } = await supabase
      .from("medication_schedules")
      .insert(
        payload.schedules.map((s) => ({
          medication_id: med.id,
          time: s.time,
          days: s.days,
        }))
      )

    if (schedError) throw schedError
  }

  const [result] = await attachSchedules(supabase, [med])
  return result
}

// Cập nhật thuốc + đồng bộ schedules (xóa cũ, insert lại)
export async function updateMedication(
  id: string,
  payload: UpdateMedicationPayload
): Promise<Medication | null> {
  const supabase = getServiceClient()
  const { schedules: newSchedules, ...medFields } = payload

  if (Object.keys(medFields).length > 0) {
    const { error } = await supabase
      .from("medications")
      .update({ ...medFields, updated_at: new Date().toISOString() })
      .eq("id", id)

    if (error) throw error
  }

  if (newSchedules !== undefined) {
    const { error: delError } = await supabase
      .from("medication_schedules")
      .delete()
      .eq("medication_id", id)

    if (delError) throw delError

    if (newSchedules.length > 0) {
      const { error: insError } = await supabase
        .from("medication_schedules")
        .insert(
          newSchedules.map((s) => ({
            medication_id: id,
            time: s.time,
            days: s.days,
          }))
        )

      if (insError) throw insError
    }
  }

  return getMedicationById(id)
}

// Xóa thuốc (schedules tự xóa theo CASCADE)
export async function deleteMedication(id: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { error } = await supabase
    .from("medications")
    .delete()
    .eq("id", id)

  if (error) throw error
  return true
}

// Cập nhật status thuốc
export async function updateMedicationStatus(
  id: string,
  status: MedicationStatus
): Promise<Medication | null> {
  return updateMedication(id, { status })
}
