export type Severity = "notice" | "warning" | "serious"
export type DisciplineLevel = 1 | 2 | 3 | 4
export type PublicProfile = {
  id: string
  name: string
  avatar: string
  role: "owner" | "caregiver"
  canReport: boolean
  work: { entryId: string; skills: string[]; years: number; introduction: string } | null
}
export type MessageProfile = PublicProfile & { canMessage: boolean }
export type RatingSummary = { count: number; average: number | null }
export type Review = {
  id: string
  stars: number
  body: string
  created_at: string
  updated_at: string
  pending: boolean
}
export type OwnReview = Pick<Review, "id" | "stars" | "body"> & { editable: boolean; evidence: string[] }
export type ReviewPage = {
  summary: RatingSummary
  canRate: boolean
  own: OwnReview | null
  reviews: Review[]
}
export type FeedbackReport = {
  id: string
  target_id: string
  target_name: string
  target_role: "owner" | "caregiver"
  reporter_name: string
  review_id: string | null
  reason: string
  context: { stars?: number; body?: string; evidence?: string[] }
  status: "pending" | "kept" | "removed" | "dismissed" | "confirmed"
  marks: number
  created_at: string
}
export type CareIncident = {
  id: string
  note: string
  level: DisciplineLevel | null
  severity: Severity | null
  created_at: string
  reports: number
}
export type Discipline = {
  permanent: boolean
  marks: { level: DisciplineLevel; severity: Severity; note: string; created_at: string }[]
}
