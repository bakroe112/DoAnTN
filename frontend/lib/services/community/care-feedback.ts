import { EVIDENCE_BUCKET, EVIDENCE_FORMATS, EVIDENCE_LIMIT } from "@/lib/community/care-evidence"
import type { CareIncident, Discipline, FeedbackReport, PublicProfile, RatingSummary, ReviewPage, Severity } from "@/lib/types/care-feedback"
import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "../client"

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getServiceClient().rpc(name, args)
  if (error?.code === "40001") throw new UserFacingError("Lịch sử kỷ luật đã thay đổi. Hãy đóng và tải lại báo cáo.")
  if (error) throw error
  return data as T
}
export function listPastCareContacts(key: string) {
  return rpc<{ id: string; name: string }[]>("care_review_contacts", { page_index: Number(key) })
}
export function loadPublicProfile<T extends PublicProfile = PublicProfile>(key: string) {
  const [source_kind, source_id] = JSON.parse(key)
  return rpc<T | null>("care_feedback_profile", { source_kind, source_id })
}
export function loadRatingSummaries(key: string) {
  return rpc<Record<string, RatingSummary>>("care_rating_summaries", { targets: JSON.parse(key) })
}
export function loadReviews(key: string) {
  const [peer, page_index] = JSON.parse(key)
  return rpc<ReviewPage | null>("care_ratings", { peer, page_index })
}
export function loadFeedbackPermissions(peer: string) {
  return rpc<{ canReport: boolean; canRate: boolean }>("care_feedback_permissions", { peer })
}
export function reportCareFeedback(report_kind: "review" | "account", target: string, reason: string) {
  return rpc<void>("care_feedback_report", { report_kind, target, reason })
}
export function loadFeedbackQueue(key: string) {
  const [page_index, focus_id, show_history] = JSON.parse(key)
  return rpc<FeedbackReport[]>("care_feedback_queue", { page_index, focus_id, show_history })
}
export function resolveCareFeedback(
  report_ids: string[], decision: FeedbackReport["status"], severity: Severity | null, note: string | null,
  existing_incident: string | null, expected_marks: number,
) {
  return rpc<void>("care_feedback_resolve", { report_ids, decision, severity, note, existing_incident, expected_marks })
}
export function loadCareIncidents(key: string) {
  const [peer, page_index] = JSON.parse(key)
  return rpc<CareIncident[]>("care_feedback_incidents", { peer, page_index })
}
export function markCareIncident(incident: string, severity: Severity, expected_marks: number) {
  return rpc<void>("care_feedback_mark", { incident, severity, expected_marks })
}
export function loadOwnDiscipline() {
  return rpc<Discipline>("care_discipline_self")
}
export function loadAdminDiscipline(peer: string) {
  return rpc<Discipline>("care_discipline_admin", { peer })
}
export async function uploadEvidence(uid: string, file: File) {
  const extension = EVIDENCE_FORMATS[file.type]
  if (!Object.hasOwn(EVIDENCE_FORMATS, file.type) || file.size < 1 || file.size > EVIDENCE_LIMIT)
    throw new UserFacingError("Chọn tệp JPG, PNG, WebP hoặc PDF, tối đa 5 MB mỗi tệp.")
  const path = uid + "/" + crypto.randomUUID() + "." + extension
  const { error } = await getServiceClient().storage.from(EVIDENCE_BUCKET).upload(path, file, {
    contentType: file.type, upsert: false,
  })
  if (error) throw error
  return path
}
export async function openEvidence(path: string) {
  const { data, error } = await getServiceClient().storage.from(EVIDENCE_BUCKET)
    .createSignedUrl(path, 60, { download: "bang-chung." + path.split(".").at(-1) })
  if (error) throw error
  return data.signedUrl
}
export async function saveCareReview(peer: string, stars: number, body: string, paths: string[]) {
  const response = await fetch("/api/care-reviews", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ peer, stars, body, paths }),
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new UserFacingError(data?.error ?? "Không thể lưu đánh giá. Vui lòng thử lại.")
  }
  window.dispatchEvent(new Event("care-rating-changed"))
}
