import { UserFacingError } from "@/lib/utils/error-message"
import type { Profile } from "@/lib/types/care-group"
import { getServiceClient } from "../client"
import { removeProfileAvatar, uploadProfileAvatar } from "./avatars"

export type UpdateMyProfilePayload = Pick<Profile, "full_name" | "phone">

export async function getMyProfile(): Promise<Profile | null> {
  const supabase = getServiceClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!user) return null

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function updateMyProfile(
  payload: UpdateMyProfilePayload,
  avatarFile?: File | null
): Promise<Profile> {
  const fullName = payload.full_name.trim()
  if (!fullName) throw new UserFacingError("Vui lòng nhập họ tên")

  const supabase = getServiceClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!user) throw new UserFacingError("Bạn chưa đăng nhập")

  let previousAvatar = ""
  if (avatarFile) {
    const { data: previous, error } = await supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", user.id)
      .maybeSingle()
    if (error) throw error
    previousAvatar = previous?.avatar_url ?? ""
  }
  const uploaded = avatarFile
    ? await uploadProfileAvatar(supabase, user.id, avatarFile)
    : null
  //  Preserve the existing image when only account fields change.
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: payload.phone.trim(),
      ...(uploaded && { avatar_url: uploaded.url }),
    })
    .eq("id", user.id)
    .select("*")
    .single()

  if (error) {
    if (uploaded) await removeProfileAvatar(supabase, user.id, uploaded.url)
    throw error
  }
  if (uploaded && previousAvatar) {
    await removeProfileAvatar(supabase, user.id, previousAvatar)
  }
  return data
}
