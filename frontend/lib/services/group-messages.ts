import { UserFacingError } from "@/lib/utils/error-message"
import { validateMessage } from "../group-messages"
import type { GroupMessage } from "../types/group-message"
import { getServiceClient } from "./client"
import { validateMessageFile } from "../message-files"
import { removeUnsentMessageFile, uploadMessageFile } from "./message-files"

export async function getGroupMessages(key: string): Promise<GroupMessage[]> {
  const [, groupId] = JSON.parse(key) as [string, string]
  const client = getServiceClient()
  const { data, error } = await client
    .from("care_group_messages")
    .select(
      "id, group_id, sender_id, content, created_at, file_path, file_name, file_type, file_size"
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100)
  if (error) throw error
  const rows = data ?? []
  const senderIds = [
    ...new Set(rows.flatMap((row) => (row.sender_id ? [row.sender_id] : []))),
  ]
  const names = new Map<string, string>()
  if (senderIds.length) {
    const { data: profiles, error: profileError } = await client
      .from("profiles")
      .select("id, full_name")
      .in("id", senderIds)
    if (profileError) throw profileError
    for (const profile of profiles ?? [])
      names.set(profile.id, profile.full_name?.trim() || "Thành viên")
  }
  return rows.reverse().map((row) => ({
    ...row,
    sender_name: names.get(row.sender_id) ?? "Thành viên",
  }))
}

export async function sendGroupMessage(
  userId: string,
  groupId: string,
  content: string,
  file?: File | null
) {
  const text = validateMessage(content, Boolean(file))
  if (file) validateMessageFile(file)
  const client = getServiceClient()
  const { data, error: authError } = await client.auth.getUser()
  if (authError) throw authError
  if (!data.user || data.user.id !== userId)
    throw new UserFacingError("Tài khoản đã thay đổi. Vui lòng tải lại trang.")
  const attachment = file
    ? await uploadMessageFile(userId, groupId, file)
    : null
  const { error } = await client
    .from("care_group_messages")
    .insert({ group_id: groupId, content: text, ...attachment })
  if (!error) return
  if (attachment) {
    //  A lost response can follow a committed insert; never delete a linked file.
    const confirmed = await client
      .from("care_group_messages")
      .select("id")
      .eq("file_path", attachment.file_path)
      .maybeSingle()
    if (!confirmed.error && confirmed.data) return
    try {
      await removeUnsentMessageFile(attachment.file_path)
    } catch {
      throw new UserFacingError(
        "Chưa xác nhận được tin nhắn. Vui lòng tải lại trước khi gửi lại."
      )
    }
  }
  throw error
}
