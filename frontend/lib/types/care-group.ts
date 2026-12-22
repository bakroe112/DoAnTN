//  Types cho Care Group architecture - map 1-1 voi schema Supabase

import type { AccountRole } from "./caregiver"

export type MemberRole = AccountRole
export type MemberStatus = "active" | "suspended"
export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked"

//  Profile - bo sung thong tin cho Supabase Auth user
export interface Profile {
  id: string
  account_role: AccountRole
  full_name: string
  phone: string
  avatar_url: string
  created_at: string
  updated_at: string
}

//  Care Group - nhom cham soc
export interface CareGroup {
  id: string
  name: string
  owner_id: string
  created_at: string
  updated_at: string
}

//  Care Group Member - thanhVien cua group
export interface CareGroupMember {
  id: string
  group_id: string
  user_id: string
  role: MemberRole
  relationship: string
  status: MemberStatus
  joined_at: string
  can_edit_health: boolean
  can_manage_medications: boolean
  created_at: string
  //  Join voi profiles
  profile?: Profile
}

//  Elderly Profile - thong tin nguoi cao tuoi
export interface ElderlyProfile {
  id: string
  care_group_id: string
  full_name: string
  date_of_birth: string | null
  gender: string
  phone: string
  address: string
  daily_habits: string
  notes: string
  avatar_url: string
  health_conditions: string
  emergency_contact: string
  emergency_contact_phone: string | null
  created_at: string
  updated_at: string
}

//  Care Group Invitation - loi moi tham gia group
export interface CareGroupInvitation {
  id: string
  group_id: string
  email: string
  invited_by: string
  role: MemberRole
  token_hash: string
  status: InvitationStatus
  expires_at: string
  created_at: string
}

//  Ket qua tra ve tu get_invitation_by_token RPC
export interface InvitationDetails {
  id: string
  group_id: string
  email: string
  role: MemberRole
  status: InvitationStatus
  expires_at: string
  group_name: string
  invited_by_name: string
}

//  Payload khi tao elderly profile
export type CreateElderlyPayload = {
  care_group_id: string
  full_name: string
  date_of_birth?: string | null
  gender?: string
  phone?: string
  address?: string
  daily_habits?: string
  notes?: string
  avatar_url?: string
  emergency_contact?: string
  emergency_contact_phone?: string
}

//  Payload khi cap nhat elderly profile
export type UpdateElderlyPayload = Partial<
  Omit<CreateElderlyPayload, "care_group_id">
>
