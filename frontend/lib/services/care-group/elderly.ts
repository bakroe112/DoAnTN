//  Elderly Profiles CRUD

import { UserFacingError } from "@/lib/utils/error-message"
import type {
  ElderlyProfile,
  CreateElderlyPayload,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import { getServiceClient } from "../client"
import { removeProfileAvatar, uploadProfileAvatar } from "./avatars"

//  Lay danh sach elderly profiles theo group
export async function getElderlyByGroup(
  groupId: string
): Promise<ElderlyProfile[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .select("*")
    .eq("care_group_id", groupId)
    .order("created_at", { ascending: false })

  if (error) throw error
  return data ?? []
}

//  Lay tat ca elderly profiles cua user (qua cac group user la thanhVien)
export async function getMyElderlyProfiles(): Promise<ElderlyProfile[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw error
  return data ?? []
}

//  Lay elderly profile theo id
export async function getElderlyById(
  id: string
): Promise<ElderlyProfile | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (error) throw error

  return data
}

//  Tao elderly profile moi (chi owner)
export async function createElderly(
  payload: CreateElderlyPayload
): Promise<ElderlyProfile> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .insert(payload)
    .select()
    .single()

  if (error) throw error
  return data
}

//  Cap nhat elderly profile (chi owner)
export async function updateElderly(
  id: string,
  payload: UpdateElderlyPayload
): Promise<ElderlyProfile | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .update(payload)
    .eq("id", id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateElderlyAvatar(
  id: string,
  file: File
): Promise<void> {
  const supabase = getServiceClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!user) throw new UserFacingError("Bạn chưa đăng nhập")

  const { data: profile, error: readError } = await supabase
    .from("elderly_profiles")
    .select("id, avatar_url")
    .eq("id", id)
    .maybeSingle()
  if (readError) throw readError
  if (!profile)
    throw new UserFacingError("Không tìm thấy hồ sơ người cao tuổi.")

  const folder = `${user.id}/elderly/${profile.id}`
  const uploaded = await uploadProfileAvatar(supabase, folder, file)
  const { data, error, status } = await supabase
    .from("elderly_profiles")
    .update({ avatar_url: uploaded.url })
    .eq("id", profile.id)
    .eq("avatar_url", profile.avatar_url)
    .select("id")
    .maybeSingle()

  //  A lost response may follow a committed update, so only clean up a confirmed rejection.
  if (!data && (!error || (status >= 400 && status < 500))) {
    await removeProfileAvatar(supabase, folder, uploaded.url)
  }
  if (error) throw error
  if (!data) {
    throw new UserFacingError(
      "Hồ sơ đã thay đổi hoặc bạn không có quyền cập nhật ảnh."
    )
  }
  if (profile.avatar_url) {
    await removeProfileAvatar(supabase, folder, profile.avatar_url)
  }
}

//  Xoa elderly profile (chi owner)
export async function deleteElderly(id: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("elderly_profiles")
    .delete()
    .eq("id", id)
    .select("id")
    .single()

  if (error) throw error
  if (!data)
    throw new UserFacingError(
      "Hồ sơ không còn khả dụng hoặc bạn không có quyền xóa"
    )
  return true
}
