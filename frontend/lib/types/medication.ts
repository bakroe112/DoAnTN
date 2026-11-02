// Types cho medication — dùng chung toàn app, map 1-1 với schema Supabase

export type MedicationStatus = "PENDING" | "TAKEN" | "SKIPPED" | "MISSED"

export interface MedicationSchedule {
  id: string
  medication_id: string
  time: string   // HH:mm
  days: string[] // ["monday", "tuesday", ...]
}

export interface Medication {
  id: string
  user_id: string
  name: string
  dosage: string
  instructions: string
  status: MedicationStatus
  schedules: MedicationSchedule[]
  created_at: string
  updated_at: string
}

export interface MedicationLog {
  id: string
  medication_id: string
  medication_name: string
  scheduled_time: string   // ISO datetime
  actual_time?: string     // ISO datetime, undefined nếu SKIPPED/MISSED
  status: MedicationStatus
  notes?: string
}

// Payload khi tạo mới thuốc (không có id, user_id, timestamps — Supabase tự sinh)
export type CreateMedicationPayload = {
  name: string
  dosage: string
  instructions: string
  status: MedicationStatus
  schedules: Array<{ time: string; days: string[] }>
}

// Payload khi update thuốc
export type UpdateMedicationPayload = Partial<
  Omit<CreateMedicationPayload, "schedules"> & {
    schedules: Array<{ id?: string; time: string; days: string[] }>
  }
>
