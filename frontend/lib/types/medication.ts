export type MedicationStatus = "PENDING" | "TAKEN" | "SKIPPED" | "MISSED"
export type TreatmentState = "active" | "paused" | "stopped"
export type MedicationUseMode = "scheduled" | "as_needed"
export type TreatmentStatus =
  TreatmentState | "upcoming" | "completed" | "between_phases"

export interface ScheduleInput {
  time: string
  days: string[]
  dosage: string
  instructions: string
}

export interface MedicationSchedule extends ScheduleInput {
  id: string
  medication_id: string
  plan_id: string
  start_date: string
  end_date: string | null
}

export interface MedicationPhase {
  id?: string
  start_date: string
  end_date: string | null
  schedules: (ScheduleInput & { id?: string })[]
  dosage: string
  instructions: string
  condition: string
  max_doses_per_day: number | null
  min_interval_hours: number | null
}

export interface MedicationPlan {
  id: string
  medication_id: string
  valid_from: string
  valid_until: string | null
  state: TreatmentState
  name: string
  strength: string
  indication: string
  use_mode: MedicationUseMode
  package_contents?: string | null
  phases: MedicationPhase[]
}

export interface Medication {
  id: string
  user_id: string
  elderly_id: string | null
  name: string
  strength: string
  indication: string
  use_mode: MedicationUseMode
  treatment_state: TreatmentState
  doctor: string
  facility: string
  prescribed_on: string | null
  condition_ids: string[]
  condition_names: string[]
  dosage: string
  instructions: string
  schedules: MedicationSchedule[]
  plans: MedicationPlan[]
  created_at: string
  updated_at: string
}

export interface MedicationLog {
  id: string
  medication_id: string
  medication_name: string
  scheduled_time: string | null
  scheduled_time_verified: boolean
  schedule_id: string | null
  actual_time: string | null
  status: MedicationStatus
  notes: string | null
  intake_kind: "scheduled" | "as_needed" | "legacy"
  dosage_snapshot: string | null
  instructions_snapshot: string | null
  recorded_by: string | null
  recorded_by_name?: string
  reason: string | null
  created_at: string
}

export type CreateMedicationPayload = {
  elderly_id: string
  name: string
  strength: string
  indication: string
  use_mode: MedicationUseMode
  doctor: string
  facility: string
  prescribed_on: string | null
  condition_ids: string[]
  phases: MedicationPhase[]
  package_contents?: string
}

export type UpdateMedicationPayload = Partial<CreateMedicationPayload> & {
  treatment_state?: TreatmentState
}

export interface ScheduledDose {
  medication_id: string
  medication_name: string
  dosage: string
  instructions: string
  package_contents?: string | null
  scheduled_time: string
  schedule_id: string
  time: string
  log: MedicationLog | null
  status: MedicationStatus
}
