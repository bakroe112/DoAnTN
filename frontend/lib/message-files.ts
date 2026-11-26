import { UserFacingError } from "@/lib/utils/error-message"

export const MESSAGE_FILE_MAX_BYTES = 10 * 1024 * 1024
const fileTypes = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  txt: "text/plain",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
} as const
export const MESSAGE_FILE_ACCEPT = Object.keys(fileTypes)
  .map((extension) => `.${extension}`)
  .join(",")

export function validateMessageFile(file: Pick<File, "name" | "size">) {
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? ""
  if (!Object.hasOwn(fileTypes, extension))
    throw new UserFacingError("Chọn ảnh, PDF, Word, Excel, TXT, CSV hoặc ZIP.")
  if (file.size <= 0 || file.size > MESSAGE_FILE_MAX_BYTES)
    throw new UserFacingError("File phải lớn hơn 0 và không quá 10 MB.")
  if (!file.name.trim() || Array.from(file.name).length > 255)
    throw new UserFacingError("Tên file phải có từ 1 đến 255 ký tự.")
  return { extension, type: fileTypes[extension as keyof typeof fileTypes] }
}

export function messageFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
