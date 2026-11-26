//  Care Group Invitations - quan ly loi moi

import { UserFacingError } from "@/lib/utils/error-message"
import type {
  CareGroupInvitation,
  InvitationDetails,
  MemberRole,
} from "@/lib/types/care-group"
import { getServiceClient } from "../client"

//  Tao invitation moi - tra ve raw token de tao link
export async function createInvitation(
  groupId: string,
  email: string,
  role: MemberRole = "caregiver"
): Promise<string> {
  const supabase = getServiceClient()

  const { data: token, error } = await supabase.rpc("create_invitation", {
    p_group_id: groupId,
    p_email: email.trim().toLowerCase(),
    p_role: role,
  })

  if (error) throw error
  if (!token) throw new UserFacingError("Không thể tạo đường dẫn lời mời")
  return token
}

//  Lay danh sach invitations cua group (chi owner)
export async function getGroupInvitations(
  groupId: string
): Promise<CareGroupInvitation[]> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_group_invitations")
    .select("*")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })

  if (error) throw error
  return data ?? []
}

//  Lay thong tin invitation qua token (cho trang accept)
export async function getInvitationByToken(
  token: string
): Promise<InvitationDetails | null> {
  const supabase = getServiceClient()

  const { data, error } = await supabase.rpc("get_invitation_by_token", {
    p_token: token,
  })

  if (error) throw error
  if (!data || data.length === 0) return null
  return data[0]
}

//  Chap nhan invitation
export async function acceptInvitation(token: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { data, error } = await supabase.rpc("accept_invitation", {
    p_token: token,
  })

  if (error) throw error
  return data
}

//  Thu hoi invitation (cap nhat status = revoked)
export async function revokeInvitation(invitationId: string): Promise<boolean> {
  const supabase = getServiceClient()

  const { data, error } = await supabase
    .from("care_group_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .select("id")
    .single()

  if (error) throw error
  if (!data)
    throw new UserFacingError(
      "Lời mời không còn khả dụng hoặc bạn không có quyền thu hồi"
    )
  return true
}

//  Tao invitation link
export function buildInvitationLink(token: string): string {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
  return `${baseUrl}/invitation/${token}`
}
