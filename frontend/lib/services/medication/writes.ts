import type {
  CreateMedicationPayload,
  MedicationLog,
  MedicationStatus,
  ScheduledDose,
  UpdateMedicationPayload,
} from "@/lib/types/medication"
import { getServiceClient } from "../client"
import { getMedicationById } from "./medications"
import { notifyMedicationChanged } from "@/lib/notifications/reminders"

//  RPC lưu thuốc và lịch uống trong cùng một giao dịch.
export async function createMedication(payload: CreateMedicationPayload) {
  const { data, error } = await getServiceClient().rpc(
    "save_elderly_medication",
    {
      p_medication_id: null,
      p_payload: payload,
    }
  )
  if (error) throw error
  const medication = await getMedicationById(data as string)
  if (!medication) throw new Error("Không thể tải thuốc vừa lưu")
  notifyMedicationChanged()
  return medication
}

export async function updateMedication(
  id: string,
  payload: UpdateMedicationPayload
) {
  const { error } = await getServiceClient().rpc("save_elderly_medication", {
    p_medication_id: id,
    p_payload: payload,
  })
  if (error) throw error
  notifyMedicationChanged()
  return getMedicationById(id)
}

export async function deleteMedication(id: string): Promise<boolean> {
  const { data, error } = await getServiceClient()
    .from("medications")
    .delete()
    .eq("id", id)
    .select("id")
    .single()
  if (error) throw error
  notifyMedicationChanged()
  return !!data
}

//  Ghi nhận đúng lần xuất hiện của lịch uống, không đổi trạng thái chung của thuốc.
export async function recordMedicationIntake(
  dose: Pick<ScheduledDose, "medication_id" | "schedule_id" | "scheduled_time">,
  status: MedicationStatus,
  notes?: string
): Promise<MedicationLog> {
  const { data, error } = await getServiceClient().rpc(
    "record_medication_intake",
    {
      p_medication_id: dose.medication_id,
      p_schedule_id: dose.schedule_id,
      p_scheduled_time: dose.scheduled_time,
      p_status: status,
      p_notes: notes ?? null,
    }
  )
  if (error) throw error
  notifyMedicationChanged()
  return data as MedicationLog
}
