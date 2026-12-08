import { getServiceClient } from "./client"
import {
  emptyHealthProfile,
  type HealthMeasurements,
  type HealthRecord,
} from "@/lib/types/health"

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
  record: HealthRecord,
  initialMeasurements: HealthMeasurements
) {
  const { profile: current } = record
  const measurements: Partial<HealthMeasurements> = {}
  const keys = [
    "weight_kg",
    "height_cm",
    "temperature_c",
    "pulse_bpm",
    "capillary_glucose_mmol_l",
  ] as const
  for (const key of keys) {
    if (current[key] !== (initialMeasurements[key] ?? null)) {
      measurements[key] = current[key]
    }
  }

  const { blood_pressure_systolic, blood_pressure_diastolic } = current
  //  The RPC accepts the two blood pressure values together, including when clearing them.
  if (
    blood_pressure_systolic !== (initialMeasurements.blood_pressure_systolic ?? null) ||
    blood_pressure_diastolic !== (initialMeasurements.blood_pressure_diastolic ?? null)
  ) {
    measurements.blood_pressure_systolic = blood_pressure_systolic
    measurements.blood_pressure_diastolic = blood_pressure_diastolic
  }

  const profile = {
    ...Object.fromEntries(
      healthTextFields.map(([key]) => [key, current[key]])
    ),
    allergy_status: current.allergy_status,
    allergies: current.allergies,
    ...measurements,
  }
  const { error } = await getServiceClient().rpc("save_elderly_health", {
    p_elderly_id: elderlyId,
    p_profile: profile,
    p_conditions: record.conditions,
  })
  if (error) throw error
}
