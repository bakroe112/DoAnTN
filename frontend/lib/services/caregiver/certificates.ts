import { UserFacingError } from "@/lib/utils/error-message"
import type {
  CaregiverCertificate,
  CertificateDraft,
} from "@/lib/types/caregiver"
import { validateCertificate } from "@/lib/caregiver-validation"
import { requireCaregiver } from "./profiles"
import { removeCaregiverDocument, uploadCaregiverDocument } from "./documents"

export async function saveCaregiverCertificate(
  draft: CertificateDraft,
  file: File | null,
  id?: string
): Promise<CaregiverCertificate> {
  const payload = validateCertificate(draft)
  const { supabase, userId } = await requireCaregiver()
  if (!id && !file) throw new UserFacingError("Vui lòng đính kèm tệp chứng chỉ")
  //  Editing changes metadata; replacing a file is an explicit delete + add operation.
  if (id) {
    const { data, error } = await supabase
      .from("caregiver_certificates")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single()
    if (error) throw error
    return data
  }
  const attachment = file!
  const path = await uploadCaregiverDocument(supabase, userId, attachment)
  const { data, error } = await supabase
    .from("caregiver_certificates")
    .insert({
      ...payload,
      user_id: userId,
      storage_path: path,
      file_name: attachment.name,
      mime_type: attachment.type,
      file_size: attachment.size,
    })
    .select("*")
    .single()
  if (error) {
    try {
      await removeCaregiverDocument(supabase, path)
    } catch {
      throw new UserFacingError(
        "Không lưu được chứng chỉ; tệp tải lên chưa được dọn. Vui lòng thử lại hoặc liên hệ hỗ trợ."
      )
    }
    throw error
  }
  return data
}

export async function deleteCaregiverCertificate(id: string) {
  const { supabase, userId } = await requireCaregiver()
  //  A tombstone preserves the path for retry if Storage deletion fails.
  const { data, error } = await supabase
    .from("caregiver_certificates")
    .update({ deleting: true })
    .eq("id", id)
    .eq("user_id", userId)
    .select("storage_path")
    .single()
  if (error) throw error
  await removeCaregiverDocument(supabase, data.storage_path)
  const deleted = await supabase
    .from("caregiver_certificates")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .single()
  if (deleted.error) throw deleted.error
}
