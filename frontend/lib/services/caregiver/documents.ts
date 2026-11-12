import { getServiceClient, type SupabaseClient } from "../client"
import { validateDocument } from "@/lib/caregiver-validation"

export const CAREGIVER_BUCKET = "caregiver-documents"

export async function uploadCaregiverDocument(
  supabase: SupabaseClient,
  userId: string,
  file: File
) {
  const extension = validateDocument(file)
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage
    .from(CAREGIVER_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return path
}

export async function removeCaregiverDocument(
  supabase: SupabaseClient,
  path: string
) {
  const { error } = await supabase.storage.from(CAREGIVER_BUCKET).remove([path])
  if (error) throw error
}

export async function getCaregiverDocumentUrl(
  certificateId: string
): Promise<string> {
  const supabase = getServiceClient()
  //  Look up the path under RLS on every retry; never trust a path from the UI.
  const { data, error } = await supabase
    .from("caregiver_certificates")
    .select("storage_path")
    .eq("id", certificateId)
    .single()
  if (error) throw error
  const result = await supabase.storage
    .from(CAREGIVER_BUCKET)
    .createSignedUrl(data.storage_path, 300)
  if (result.error) throw result.error
  return result.data.signedUrl
}
