import {
  BILLING_PAGE_SIZE,
  billingMonthRange,
  validatePaymentDraft,
} from "@/lib/billing"
import type {
  BillingFilter,
  BillingHistory,
  CaregiverPayment,
  PaymentDraft,
  PaymentSummary,
} from "@/lib/types/billing"
import { getServiceClient } from "./client"

export async function getPaymentPayees(
  groupId: string
): Promise<{ caregiver_id: string; caregiver_name: string }[]> {
  const { data, error } = await getServiceClient().rpc(
    "caregiver_payment_payees",
    { p_group_id: groupId }
  )
  if (error) throw error
  return data ?? []
}

export async function getBillingHistory(key: string): Promise<BillingHistory> {
  const {
    groupId,
    month,
    workMonth = "",
    caregiverId,
    page,
  } = JSON.parse(key) as BillingFilter & { groupId: string; userId: string }
  const { from, until } = billingMonthRange(month)
  const work = billingMonthRange(workMonth)
  const client = getServiceClient()
  let query = client
    .from("caregiver_payments")
    .select("*, receipt:payment_receipts(*)")
    .eq("group_id", groupId)
  if (from) query = query.gte("paid_on", from)
  if (until) query = query.lt("paid_on", until)
  if (work.from) query = query.gte("period_end", work.from)
  if (work.until) query = query.lt("period_start", work.until)
  if (caregiverId) query = query.eq("caregiver_id", caregiverId)
  const [history, totals] = await Promise.all([
    query
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(page * BILLING_PAGE_SIZE, (page + 1) * BILLING_PAGE_SIZE - 1),
    client
      .rpc(
        workMonth
          ? "caregiver_payment_summary_by_period"
          : "caregiver_payment_summary",
        {
          p_group_id: groupId,
          p_from: from,
          p_until: until,
          p_caregiver_id: caregiverId || null,
          ...(workMonth
            ? { p_work_from: work.from, p_work_until: work.until }
            : {}),
        }
      )
      .single(),
  ])
  if (history.error) throw history.error
  if (totals.error) throw totals.error
  const summary = totals.data as PaymentSummary
  return {
    payments: (history.data ?? []) as CaregiverPayment[],
    summary: {
      payment_count: Number(summary.payment_count),
      care_delivery: Number(summary.care_delivery),
      extra: Number(summary.extra),
      total: Number(summary.total),
    },
  }
}

export async function recordPayment(
  groupId: string,
  id: string,
  draft: PaymentDraft
) {
  const payload = validatePaymentDraft(draft)
  const client = getServiceClient()
  const { data, error } = await client
    .from("caregiver_payments")
    .insert({ ...payload, group_id: groupId, id })
    .select("*")
    .single()
  if (!error) return data as CaregiverPayment
  //  A retry after a lost response must not record the same payment twice.
  if (error.code === "23505") {
    const existing = await client
      .from("caregiver_payments")
      .select("*")
      .eq("id", id)
      .eq("group_id", groupId)
      .single()
    if (
      !existing.error &&
      Object.entries(payload).every(
        ([key, value]) => existing.data[key] === value
      )
    )
      return existing.data as CaregiverPayment
  }
  throw error
}
