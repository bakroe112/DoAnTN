import { UserFacingError } from "@/lib/utils/error-message"

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024
export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"]

export function validateAvatar(file: File) {
  if (!AVATAR_MIME_TYPES.includes(file.type)) {
    throw new UserFacingError("Vui lòng chọn ảnh JPG, PNG hoặc WebP.")
  }
  if (file.size === 0 || file.size > AVATAR_MAX_BYTES) {
    throw new UserFacingError("Ảnh phải có dung lượng lớn hơn 0 và tối đa 5 MB.")
  }
}
