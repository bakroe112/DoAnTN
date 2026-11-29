import { getServiceClient } from "../client"
import type { CommunityComment } from "@/lib/types/community"

export async function listComments(key: string): Promise<{ items: CommunityComment[]; count: number; total: number }> {
  const { entry, parent, page } = JSON.parse(key)
  let query = getServiceClient()
    .from("community_comments")
    .select("*", { count: "exact" })
    .eq("entry_id", entry)
    .order("created_at", { ascending: Boolean(parent) })
    .order("id")
    .range(page * 20, page * 20 + 19)
  query = parent ? query.eq("parent_id", parent) : query.is("parent_id", null)
  const [{ data, error, count }, total] = await Promise.all([
    query,
    getServiceClient().from("community_comments").select("id", { count: "exact", head: true }).eq("entry_id", entry),
  ])
  if (error) throw error
  if (total.error) throw total.error
  return { items: data ?? [], count: count ?? 0, total: total.count ?? 0 }
}
