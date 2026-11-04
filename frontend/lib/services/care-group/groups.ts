//  Care Group CRUD - quan ly nhom cham soc

import type { CareGroup } from "@/lib/types/care-group"
import { getServiceClient } from "../client"

//  Tao care group moi (atomic: tao group + owner membership)
export async function createCareGroup(name: string): Promise<CareGroup> {
  const supabase = getServiceClient()

  const { data: groupId, error } = await supabase.rpc("create_care_group", {
    p_name: name,
  })

  if (error) throw error
  if (!groupId) throw new Error("Khong the tao care group")

  //  Fetch group vua tao
  const { data: group, error: fetchError } = await supabase
    .from("care_groups")
    .select("*")
    .eq("id", groupId)
    .single()

  if (fetchError) throw fetchError
  return group
}

//  Lay tat ca care group cua user hien tai (RLS loc tu dong)
export async function getMyCareGroups(): Promise<CareGroup[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_groups")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw error
  return data ?? []
}

//  Lay care group theo id
export async function getCareGroupById(id: string): Promise<CareGroup | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_groups")
    .select("*")
    .eq("id", id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw error
  }

  return data
}

//  Cap nhat ten care group
export async function updateCareGroup(
  id: string,
  name: string
): Promise<CareGroup | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_groups")
    .update({ name })
    .eq("id", id)
    .select()
    .single()

  if (error) throw error
  return data
}

//  Xoa care group (chi owner)
export async function deleteCareGroup(id: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { error } = await supabase.from("care_groups").delete().eq("id", id)

  if (error) throw error
  return true
}

//  Lay profile cua user hien tai
export async function getMyProfile() {
  const supabase = getServiceClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  if (error) {
    if (error.code === "PGRST116") return null
    throw error
  }

  return data
}

//  Cap nhat profile cua user hien tai
export async function updateMyProfile(payload: {
  full_name?: string
  phone?: string
  avatar_url?: string
}) {
  const supabase = getServiceClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Chua dang nhap")

  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", user.id)
    .select()
    .single()

  if (error) throw error
  return data
}
