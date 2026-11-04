//  Types dùng chung cho dữ liệu thuốc trong Supabase.

export type MedicationStatus = "PENDING" | "TAKEN" | "SKIPPED" | "MISSED"

export interface MedicationSchedule {
  id: string
  medication_id: string
  time: string //  HH:mm
  days: string[] //  ["monday", "tuesday", ...]
}

export interface Medication {
  id: string
  user_id: string
  elderly_id: string | null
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
  scheduled_time: string //  ISO datetime
  actual_time?: string | null //  ISO datetime khi đã uống
  status: MedicationStatus
  notes?: string | null
}

//  Thuốc mới phải gắn với một hồ sơ người cao tuổi.
export type CreateMedicationPayload = {
  name: string
  dosage: string
  instructions: string
  status: MedicationStatus
  schedules: Array<{ time: string; days: string[] }>
  elderly_id: string
}

//  Payload khi cập nhật thuốc.
export type UpdateMedicationPayload = Partial<
  Omit<CreateMedicationPayload, "schedules"> & {
    schedules: Array<{ id?: string; time: string; days: string[] }>
  }
>
