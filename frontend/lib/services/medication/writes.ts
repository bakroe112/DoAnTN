import type {
  CreateMedicationPayload,
  MedicationLog,
  MedicationStatus,
  UpdateMedicationPayload,
} from "@/lib/types/medication"
import { getServiceClient } from "../client"
import { getMedicationById } from "./medications"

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
  return !!data
}

export async function updateMedicationStatus(
  id: string,
  status: MedicationStatus
) {
  const { error } = await getServiceClient()
    .from("medications")
    .update({ status })
    .eq("id", id)
    .select("id")
    .single()
  if (error) throw error
  return getMedicationById(id)
}

//  Trạng thái và lịch sử phải cùng thành công hoặc cùng rollback.
export async function recordMedicationIntake(
  medicationId: string,
  status: MedicationStatus,
  notes?: string
): Promise<MedicationLog> {
  const { data, error } = await getServiceClient().rpc(
    "record_medication_intake",
    {
      p_medication_id: medicationId,
      p_status: status,
      p_notes: notes ?? null,
    }
  )
  if (error) throw error
  return data as MedicationLog
}
