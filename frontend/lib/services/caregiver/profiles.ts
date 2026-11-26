import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "../client"
import type {
  CaregiverDetails,
  CaregiverProfile,
  CaregiverProfileDraft,
} from "@/lib/types/caregiver"
import { validateCaregiverProfile } from "@/lib/caregiver-validation"

export async function requireCaregiver() {
  const supabase = getServiceClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error) throw error
  if (!user) throw new UserFacingError("Bạn chưa đăng nhập")
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("account_role")
    .eq("id", user.id)
    .single()
  if (profileError) throw profileError
  if (profile.account_role !== "caregiver")
    throw new UserFacingError("Chỉ caregiver được cập nhật hồ sơ nghề nghiệp")
  return { supabase, userId: user.id }
}

export async function getCaregiverDetails(
  userId: string
): Promise<CaregiverDetails> {
  const supabase = getServiceClient()
  const [profile, certificates] = await Promise.all([
    supabase
      .from("caregiver_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("caregiver_certificates")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ])
  if (profile.error) throw profile.error
  if (certificates.error) throw certificates.error
  return { profile: profile.data, certificates: certificates.data ?? [] }
}

export async function saveCaregiverProfile(
  draft: CaregiverProfileDraft
): Promise<CaregiverProfile> {
  const payload = validateCaregiverProfile(draft)
  const { supabase, userId } = await requireCaregiver()
  const { data, error } = await supabase
    .from("caregiver_profiles")
    .upsert({ user_id: userId, ...payload }, { onConflict: "user_id" })
    .select("*")
    .single()
  if (error) throw error
  return data
}
