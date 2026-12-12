import { getServiceClient } from "./client"

export const SUPPORT_SUBJECT_MAX_LENGTH = 120
export const SUPPORT_MESSAGE_MAX_LENGTH = 2000
export const SUPPORT_REQUESTS_PAGE_SIZE = 20

type SupportRequestDraft = { id: string; subject: string; message: string }

type SupportRequest = SupportRequestDraft & {
  sender_id: string
  created_at: string
}

export async function sendSupportRequest(draft: SupportRequestDraft) {
  const { error } = await getServiceClient()
    .from("account_support_requests")
    .insert(draft)
  //  A retry with the same ID can follow a successful insert whose response was lost.
  if (error && error.code !== "23505") throw error
}

export async function listSupportRequests(
  key: string
): Promise<SupportRequest[]> {
  const start = Number(key) * SUPPORT_REQUESTS_PAGE_SIZE
  const { data, error } = await getServiceClient()
    .from("account_support_requests")
    .select("id, sender_id, subject, message, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .order("sender_id", { ascending: false })
    .range(start, start + SUPPORT_REQUESTS_PAGE_SIZE)

  if (error) throw error
  return data ?? []
}
