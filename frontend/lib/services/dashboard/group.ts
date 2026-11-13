import type { PaymentReportRow, ReportRange } from "../../types/dashboard"
import { summarizeMedication } from "../../dashboard/medication"
import { summarizePayments } from "../../dashboard/payments"
import { timestampBounds, validateReportRange } from "../../dashboard/dates"
import { getServiceClient } from "../client"
import { getReportAccess } from "./access"
import { ReportAccessError } from "../../dashboard/errors"
import { readReportPages, REPORT_PAGE_SIZE } from "./pagination"
import {
  flattenMedicationRow,
  reportLogColumns,
  type JoinedMedicationRow,
} from "./medication-rows"
export { getElderReport } from "./elder-health"

type GroupKey = [string, string, ReportRange?, string?]

export async function getMedicationReport(key: string) {
  const [userId, groupId, input] = JSON.parse(key) as GroupKey
  const range = validateReportRange(input!)
  const bounds = timestampBounds(range)
  const accessKey = JSON.stringify([userId, groupId])
  await getReportAccess(accessKey)
  const client = getServiceClient()
  const rows = await readReportPages<JoinedMedicationRow>((after) => {
    let query = client
      .from("medication_logs")
      .select(reportLogColumns)
      .eq("medications.elderly_profiles.care_group_id", groupId)
      .gte("occurred_at", bounds.from)
      .lt("occurred_at", bounds.until)
      .order("id")
      .limit(REPORT_PAGE_SIZE)
    if (after) query = query.gt("id", after)
    return query.returns<JoinedMedicationRow[]>()
  })
  await getReportAccess(accessKey)
  return summarizeMedication(rows.map(flattenMedicationRow), range)
}

export async function getPaymentReport(key: string) {
  const [userId, groupId, input] = JSON.parse(key) as GroupKey
  const range = validateReportRange(input!)
  const accessKey = JSON.stringify([userId, groupId])
  const access = await getReportAccess(accessKey)
  const client = getServiceClient()
  const rows = await readReportPages<PaymentReportRow>((after) => {
    let query = client
      .from("caregiver_payments")
      .select(
        "id,caregiver_id,caregiver_name,paid_on,billing_unit,quantity,unit_rate,period_start,period_end,care_delivery,extra,total,notes,created_at"
      )
      .eq("group_id", groupId)
      .gte("paid_on", range.from)
      .lt("paid_on", range.until)
      .order("id")
      .limit(REPORT_PAGE_SIZE)
    if (!access.isOwner) query = query.eq("caregiver_id", userId)
    if (after) query = query.gt("id", after)
    return query
  })
  const latest = await getReportAccess(accessKey)
  if (latest.isOwner !== access.isOwner)
    throw new ReportAccessError(
      "Quyền thanh toán đã thay đổi. Vui lòng tải lại báo cáo."
    )
  return summarizePayments(rows, range)
}
