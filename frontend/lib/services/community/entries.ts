import { getServiceClient } from "../client"
import type { CommunityEntry, CommunityIdentity } from "@/lib/types/community"
import { UserFacingError } from "@/lib/utils/error-message"

const SAFE_FEEDBACK = new Set([
  "Không thể vô hiệu hóa admin hoạt động cuối cùng",
  "Chọn ít nhất một kỹ năng và ca chăm sóc hợp lệ",
  "Khu vực, ngày, lịch, giá hoặc kinh nghiệm không hợp lệ",
  "Không thể liên hệ từ bài này",
  "Tài khoản bên nhận không hoạt động",
  "Bình luận khác bài",
  "Bình luận từ 1 đến 2000 ký tự",
  "Trạng thái hoặc lý do duyệt không hợp lệ",
  "Vui lòng nhập lý do kiểm duyệt (tối đa 2000 ký tự).",
  "Nội dung đã thay đổi. Vui lòng tải lại trước khi kiểm duyệt.",
  "Ảnh bài đăng không hợp lệ hoặc chưa tải lên.",
])

export type CommunityAction =
  | "save_entry"
  | "entry_state"
  | "review"
  | "comment"
  | "edit_comment"
  | "delete_comment"
  | "report"
  | "resolve_report"
  | "open_chat"
  | "send_message"
  | "read_chat"
  | "invite_chat"
  | "account"

export async function communityWrite(action: CommunityAction, payload: Record<string, unknown>) {
  const { data, error } = await getServiceClient().rpc("community_write", { action, payload })
  if (error) {
    if (SAFE_FEEDBACK.has(error.message)) throw new UserFacingError(error.message)
    if (error.code === "23505" && action === "save_entry")
      throw new UserFacingError("Bạn đã có hồ sơ nhận việc. Hãy mở và chỉnh sửa hồ sơ hiện có.")
    throw error
  }
  return data as { id: string }
}
export async function communityIdentity(): Promise<CommunityIdentity> {
  const { data, error } = await getServiceClient().rpc("community_identity")
  if (error) throw error
  return data
}
export async function listEntries(key: string): Promise<CommunityEntry[]> {
  const {
    kind,
    mine,
    author,
    region,
    page = 0,
    pending,
    reviewStatus,
    moderation,
    titleSearch,
    skill,
    years,
    minRate = 0,
    maxRate,
    unit,
    slots,
  } = JSON.parse(key)
  let query = getServiceClient()
    .from("community_entries")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    .range(page * 20, page * 20 + 19)
  if (kind) query = query.eq("kind", kind)
  else if (!moderation) query = query.neq("kind", "profile")
  if (mine) query = query.eq("author_id", author)
  else if (reviewStatus !== "all") query = query.eq("status", reviewStatus ?? (pending ? "pending" : "published"))
  if (titleSearch?.trim()) query = query.ilike("title", `%${titleSearch.trim().replace(/[%_]/g, "")}%`)
  if (region) query = query.ilike("region", `%${region.replace(/[%_]/g, "")}%`)
  if (skill) query = query.contains("criteria", { skills: [skill] })
  if (years) query = query.gte("experience", Number(years))
  const hasMaxRate = maxRate != null && maxRate !== ""
  if (minRate > 0 || hasMaxRate) query = query.eq("billing_unit", unit)
  if (minRate > 0) query = query.gte("price", minRate)
  if (hasMaxRate) query = query.lte("price", Number(maxRate))
  if (slots?.length) query = query.contains("criteria", { slots })
  if (kind === "profile" && !mine && !pending && !reviewStatus) query = query.eq("is_open", true)
  const { data, error } = await query
  if (error) throw error
  return data ?? []
}
export async function getEntry(id: string): Promise<CommunityEntry> {
  const { data, error } = await getServiceClient().from("community_entries").select("*").eq("id", id).single()
  if (error) throw error
  return data
}
export async function recommendations(key: string): Promise<CommunityEntry[]> {
  const [entry, page] = JSON.parse(key)
  const { data, error } = await getServiceClient().rpc("community_recommend", { entry, page })
  if (error) throw error
  return data
}
