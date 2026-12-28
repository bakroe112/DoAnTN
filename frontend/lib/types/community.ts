export type EntryKind = "knowledge" | "request" | "introduction" | "profile"
export type ReviewStatus = "draft" | "pending" | "published" | "rejected" | "hidden" | "archived"
export interface CareCriteria {
  region: string
  district: string
  skills: string[]
  years: number
  from: string
  to: string
  dates_negotiable?: boolean
  slots: string[]
  schedule_negotiable?: boolean
  rate: number
  unit: "hour" | "shift"
}
export interface CommunityEntry {
  id: string
  author_id: string
  kind: EntryKind
  title: string
  body: string
  author_name: string
  avatar_url: string
  image_path?: string | null
  criteria: CareCriteria
  status: ReviewStatus
  is_open: boolean
  review_note: string
  created_at: string
  updated_at: string
  score?: number
  reasons?: string[]
}
export interface CommunityComment {
  id: string
  entry_id: string
  author_id: string
  author_name: string
  avatar_url: string
  parent_id: string | null
  reply_to_name: string
  body: string
  status: "visible" | "hidden" | "deleted"
  created_at: string
  edited_at: string | null
}
export interface CommunityReport {
  id: string
  reporter_id: string
  target_kind: "entry" | "comment"
  target_id: string
  reason: string
  context: Partial<CommunityEntry & CommunityComment>
  status: "pending" | "dismissed" | "hidden" | "deleted"
  created_at: string
}
export interface CommunityIdentity {
  active: boolean
  is_admin: boolean
}
export interface ManagedAccount {
  id: string
  full_name: string
  email: string
  account_role: "owner" | "caregiver"
  locked: boolean
  permanent?: boolean
  is_admin: boolean
}
export interface ManagedAccountDetails extends ManagedAccount {
  phone: string
  avatar_url: string
  created_at: string
  last_sign_in_at: string | null
  email_confirmed: boolean
  sign_in_disabled: boolean
  content_count: number
  caregiver_profile: {
    introduction: string
    years_experience: number
    experience_description: string
    skills: string[]
  } | null
}
export interface DirectConversation {
  id: string
  owner_id: string
  caregiver_id: string
  owner_name: string
  caregiver_name: string
  owner_read_at: string
  caregiver_read_at: string
  updated_at: string
  unread_count: number
}
export interface DirectMessage {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  entry_id: string | null
  invitation_token: string | null
  created_at: string
}
