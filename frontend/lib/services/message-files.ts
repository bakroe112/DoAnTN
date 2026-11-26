import { UserFacingError } from "@/lib/utils/error-message"
import { validateMessageFile } from "../message-files"
import { getServiceClient } from "./client"

export const MESSAGE_FILE_BUCKET = "message-attachments"

export async function uploadMessageFile(
  userId: string,
  groupId: string,
  file: File
) {
  const { extension, type } = validateMessageFile(file)
  const path = `${groupId}/${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await getServiceClient()
    .storage.from(MESSAGE_FILE_BUCKET)
    .upload(path, file.slice(0, file.size, type), {
      contentType: type,
      upsert: false,
    })
  if (error) throw error
  return {
    file_path: path,
    file_name: file.name.trim(),
    file_type: type,
    file_size: file.size,
  }
}

export async function getMessageFileUrl(messageId: string) {
  const client = getServiceClient()
  const { data: message, error: readError } = await client
    .from("care_group_messages")
    .select("file_path, file_name")
    .eq("id", messageId)
    .single()
  if (readError) throw readError
  if (!message.file_path) throw new UserFacingError("Không tìm thấy file đính kèm.")
  const { data, error } = await client.storage
    .from(MESSAGE_FILE_BUCKET)
    .createSignedUrl(message.file_path, 60, {
      download: message.file_name || true,
    })
  if (error) throw error
  return data.signedUrl
}

export async function removeUnsentMessageFile(path: string) {
  const { error } = await getServiceClient()
    .storage.from(MESSAGE_FILE_BUCKET)
    .remove([path])
  if (error) throw error
}
