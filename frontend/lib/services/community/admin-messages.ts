import { getServiceClient } from "../client"

export type AdminThread = {
  id: string; updated_at: string; title: string; can_reply: boolean; unread: number
}
export type AdminMessage = {
  id: string; thread_id: string; sender_id: string; body: string; created_at: string
}
export async function listAdminThreads(key: string): Promise<AdminThread[]> {
  const [page_index, selected] = JSON.parse(key)
  const { data, error } = await getServiceClient().rpc("admin_message_inbox", { page_index, selected })
  if (error) throw error
  return data
}
export async function listAdminMessages(key: string): Promise<AdminMessage[]> {
  const [thread, page] = JSON.parse(key)
  const { data, error } = await getServiceClient().from("admin_messages").select("*")
    .eq("thread_id", thread).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(page * 30, page * 30 + 29)
  if (error) throw error
  return data.reverse()
}
export async function sendAdminMessage(message_id: string, content: string, destination: { thread: string } | { recipient: string }) {
  const { data, error } = await getServiceClient().rpc("admin_message_send", { message_id, content, ...destination })
  if (error) throw error
  return data as string
}
export async function readAdminMessage(thread: string, last_message: string) {
  const { error } = await getServiceClient().rpc("admin_message_read", { thread, last_message })
  if (error) throw error
}
