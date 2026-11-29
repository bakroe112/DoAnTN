import type { CommunityReport, ManagedAccount, ManagedAccountDetails, CareCriteria } from "@/lib/types/community"
import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "../client"

export async function listAccounts(key: string): Promise<ManagedAccount[]> {
  const { term, page } = JSON.parse(key)
  const { data, error } = await getServiceClient().rpc("community_accounts_list", { term, page })
  if (error) throw error
  return data
}
export async function accountDetails(target: string): Promise<ManagedAccountDetails> {
  const { data, error } = await getServiceClient().rpc("community_account_details", { target })
  if (error) {
    if (error.code === "P0002") throw new UserFacingError("Không tìm thấy tài khoản.")
    throw error
  }
  return data
}
export async function adminEditEntry(
  entryId: string,
  payload: { title: string; body: string; criteria: CareCriteria },
  reason: string
) {
  const { data, error } = await getServiceClient().rpc("community_admin_edit", { entry_id: entryId, payload, reason })
  if (error) {
    if (error.code === "22023") throw new UserFacingError("Kiểm tra thông tin và lý do chỉnh sửa nội dung.")
    throw error
  }
  return data as { id: string }
}
export async function listReports(key: string): Promise<CommunityReport[]> {
  const { page } = JSON.parse(key)
  const { data, error } = await getServiceClient()
    .from("community_reports")
    .select("*")
    .eq("status", "pending")
    .order("created_at")
    .order("id")
    .range(page * 20, page * 20 + 19)
  if (error) throw error
  return data ?? []
}
