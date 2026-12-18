import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "../client"

const bucket = "community-entry-images"
const maxBytes = 5 * 1024 * 1024
const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const

export const ENTRY_IMAGE_ACCEPT = Object.keys(extensions).join(",")

export function validateEntryImage(file: File) {
  if (!Object.hasOwn(extensions, file.type)) throw new UserFacingError("Chọn ảnh JPG, PNG hoặc WebP.")
  if (file.size === 0 || file.size > maxBytes) throw new UserFacingError("Ảnh phải có dung lượng từ 1 byte đến 5 MB.")
  return extensions[file.type as keyof typeof extensions]
}

export async function uploadEntryImage(userId: string, file: File) {
  const extension = validateEntryImage(file)
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error } = await getServiceClient().storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw new UserFacingError("Không thể tải ảnh lên. Vui lòng thử lại.")
  return path
}

export async function getEntryImageUrl(path: string) {
  const { data, error } = await getServiceClient().storage.from(bucket).createSignedUrl(path, 300)
  if (error) throw error
  return data.signedUrl
}

export async function removeUnusedEntryImage(path: string) {
  await getServiceClient().storage.from(bucket).remove([path])
}
