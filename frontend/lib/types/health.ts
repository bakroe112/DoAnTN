export type AllergyStatus = "unknown" | "none" | "known"
export const allergySeverityLevels = [1, 2, 3, 4, 5] as const
export type AllergySeverity = (typeof allergySeverityLevels)[number]
export type ConditionStatus = "active" | "controlled" | "resolved"

export interface HealthCondition {
  id: string
  elderly_id: string
  name: string
  is_chronic: boolean
  status: ConditionStatus
  diagnosed_on: string | null
  notes: string
  archived: boolean
}

export interface Allergy {
  name: string
  reaction: string
  severity?: AllergySeverity
}

export interface HealthMeasurements {
  weight_kg: number | null
  height_cm: number | null
  blood_pressure_systolic: number | null
  blood_pressure_diastolic: number | null
  temperature_c: number | null
  pulse_bpm: number | null
  capillary_glucose_mmol_l: number | null
}

export interface HealthProfile extends HealthMeasurements {
  elderly_id: string
  allergy_status: AllergyStatus
  allergies: Allergy[]
  medical_history: string
  surgical_history: string
  family_history: string
  diet: string
  exercise: string
  sleep: string
  tobacco: string
  alcohol: string
  care_notes: string
  updated_at: string | null
  updated_by: string | null
  updater_name?: string
}

export interface HealthRecord {
  profile: HealthProfile
  conditions: HealthCondition[]
}

export interface CarePermissions {
  can_edit_health: boolean
  can_manage_medications: boolean
}

export const emptyHealthProfile = (elderlyId: string): HealthProfile => ({
  elderly_id: elderlyId,
  weight_kg: null,
  height_cm: null,
  blood_pressure_systolic: null,
  blood_pressure_diastolic: null,
  temperature_c: null,
  pulse_bpm: null,
  capillary_glucose_mmol_l: null,
  allergy_status: "unknown",
  allergies: [],
  medical_history: "",
  surgical_history: "",
  family_history: "",
  diet: "",
  exercise: "",
  sleep: "",
  tobacco: "",
  alcohol: "",
  care_notes: "",
  updated_at: null,
  updated_by: null,
})
