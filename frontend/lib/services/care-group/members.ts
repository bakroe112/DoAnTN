//  Care Group Members - quan ly thanhVien

import type { CareGroupMember, MemberStatus, Profile } from "@/lib/types/care-group"
import { getServiceClient } from "../client"

//  Lay danh sach thanhVien cua group
export async function getGroupMembers(
  groupId: string
): Promise<CareGroupMember[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_group_members")
    .select("*")
    .eq("group_id", groupId)
    .order("joined_at", { ascending: true })

  if (error) throw error
  const members: CareGroupMember[] = data ?? []
  if (members.length === 0) return []

  //  user_id references auth.users, so profiles must be fetched separately.
  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .in("id", [...new Set(members.map((member) => member.user_id))])

  if (profileError) throw profileError
  const profilesById = new Map<string, Profile>(
    (profiles ?? []).map((profile: Profile) => [profile.id, profile])
  )
  return members.map((member) => ({
    ...member,
    profile: profilesById.get(member.user_id),
  }))
}

//  Cap nhat trang thai member (suspend/reactivate) - chi owner
export async function updateMemberStatus(
  memberId: string,
  status: MemberStatus
): Promise<boolean> {
  const supabase = getServiceClient()

  const { data, error } = await supabase.rpc("update_member_status", {
    p_member_id: memberId,
    p_status: status,
  })

  if (error) throw error
  return data
}

//  Xoa member khoi group - chi owner
export async function removeMember(memberId: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { data, error } = await supabase.rpc("remove_member", {
    p_member_id: memberId,
  })

  if (error) throw error
  return data
}
