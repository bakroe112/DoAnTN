import { UserFacingError } from "@/lib/utils/error-message"

export const RECEIPT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp"
export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024
const types = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const

export function validateReceiptFile(
  file: Pick<File, "name" | "type" | "size">
) {
  if (!Object.hasOwn(types, file.type))
    throw new UserFacingError("Biên lai chỉ nhận PDF, JPG, PNG hoặc WEBP.")
  if (file.size <= 0 || file.size > RECEIPT_MAX_BYTES)
    throw new UserFacingError("Biên lai phải lớn hơn 0 và không quá 10 MB.")
  if (!file.name.trim() || file.name.length > 255)
    throw new UserFacingError("Tên tệp biên lai phải có từ 1 đến 255 ký tự.")
  return types[file.type as keyof typeof types]
}
