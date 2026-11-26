//  Elderly Profiles CRUD

import { UserFacingError } from "@/lib/utils/error-message"
import type {
  ElderlyProfile,
  CreateElderlyPayload,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import { getServiceClient } from "../client"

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
    throw new UserFacingError("Hồ sơ không còn khả dụng hoặc bạn không có quyền xóa")
  return true
}
