import { getServiceClient } from "./client"
import { emptyHealthProfile, type HealthRecord } from "@/lib/types/health"

export const healthTextFields = [
  ["medical_history", "Tiền sử bệnh"],
  ["surgical_history", "Tiền sử phẫu thuật"],
  ["family_history", "Tiền sử gia đình"],
  ["diet", "Ăn uống"],
  ["exercise", "Vận động"],
  ["sleep", "Giấc ngủ"],
  ["tobacco", "Hút thuốc"],
  ["alcohol", "Rượu bia"],
  ["care_notes", "Ghi chú chăm sóc"],
] as const

export async function getHealthRecord(
  elderlyId: string
): Promise<HealthRecord> {
  const client = getServiceClient()
  const [profile, conditions] = await Promise.all([
    client
      .from("elderly_health_profiles")
      .select("*")
      .eq("elderly_id", elderlyId)
      .maybeSingle(),
    client
      .from("elderly_health_conditions")
      .select("*")
      .eq("elderly_id", elderlyId)
      .eq("archived", false)
      .order("name"),
  ])
  if (profile.error) throw profile.error
  if (conditions.error) throw conditions.error
  const result = profile.data ?? emptyHealthProfile(elderlyId)
  if (result.updated_by) {
    const updater = await client
      .from("profiles")
      .select("full_name")
      .eq("id", result.updated_by)
      .maybeSingle()
    if (updater.error) throw updater.error
    result.updater_name = updater.data?.full_name || "Thành viên trước đây"
  }
  return { profile: result, conditions: conditions.data ?? [] }
}

export async function saveHealthRecord(
  elderlyId: string,
  record: HealthRecord
) {
  const profile = {
    ...Object.fromEntries(
      healthTextFields.map(([key]) => [key, record.profile[key]])
    ),
    allergy_status: record.profile.allergy_status,
    allergies: record.profile.allergies,
    weight_kg: record.profile.weight_kg,
    height_cm: record.profile.height_cm,
    blood_pressure_systolic: record.profile.blood_pressure_systolic,
    blood_pressure_diastolic: record.profile.blood_pressure_diastolic,
    temperature_c: record.profile.temperature_c,
    pulse_bpm: record.profile.pulse_bpm,
    capillary_glucose_mmol_l: record.profile.capillary_glucose_mmol_l,
  }
  const { error } = await getServiceClient().rpc("save_elderly_health", {
    p_elderly_id: elderlyId,
    p_profile: profile,
    p_conditions: record.conditions,
  })
  if (error) throw error
}
