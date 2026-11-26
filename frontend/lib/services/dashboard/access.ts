import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "../client"
import { ReportAccessError } from "../../dashboard/errors"

export async function assertReportUser(userId: string) {
  const client = getServiceClient()
  const { data, error } = await client.auth.getUser()
  if (error)
    throw new ReportAccessError(
      "Không thể xác nhận tài khoản. Vui lòng thử lại."
    )
  if (!userId || data.user?.id !== userId)
    throw new ReportAccessError(
      "Tài khoản đã thay đổi. Vui lòng tải lại trang."
    )
  return client
}

export async function getReportAccess(
  key: string
): Promise<{ isOwner: boolean }> {
  const [userId, groupId] = JSON.parse(key) as [string, string]
  if (!groupId) throw new UserFacingError("Vui lòng chọn nhóm chăm sóc.")
  const client = await assertReportUser(userId)
  const { data, error } = await client
    .from("care_group_members")
    .select("role")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle()
  if (error)
    throw new ReportAccessError(
      "Không thể xác nhận quyền truy cập nhóm. Vui lòng thử lại."
    )
  if (!data)
    throw new ReportAccessError("Bạn không còn quyền xem báo cáo của nhóm này.")
  return { isOwner: data.role === "owner" }
}
