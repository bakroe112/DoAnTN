import { getServiceClient } from "../client"
import type { DirectConversation, DirectMessage } from "@/lib/types/community"

export async function listConversations(): Promise<DirectConversation[]> {
  const { data, error } = await getServiceClient()
    .from("direct_inbox")
    .select("*")
    .order("updated_at", { ascending: false })
    .order("id")
  if (error) throw error
  return data ?? []
}
export async function getConversation(id: string): Promise<DirectConversation & { is_care_pair: boolean }> {
  const { data, error } = await getServiceClient().from("direct_conversations").select("*").eq("id", id).single()
  if (error) throw error
  return data
}
export async function openGroupPeerChat(messageId: string): Promise<string> {
  const { data, error } = await getServiceClient().rpc("open_group_peer_chat", { message_id: messageId })
  if (error) throw error
  return data
}
export async function listDirectMessages(key: string): Promise<DirectMessage[]> {
  const [id, page] = JSON.parse(key)
  const { data, error } = await getServiceClient()
    .from("direct_messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(page * 30, page * 30 + 29)
  if (error) throw error
  return (data ?? []).reverse()
}
