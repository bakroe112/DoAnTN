import { UserFacingError } from "@/lib/utils/error-message"
import type { BankAccountFields } from "./types/billing-transfers"

export const BANK_NAME_LIMIT = 120
export const ACCOUNT_NUMBER_LIMIT = 50
export const TRANSFER_QR_ACCEPT = "image/jpeg,image/png,image/webp"

const qrTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const

export function validateBankAccount(
  fields: BankAccountFields
): BankAccountFields {
  const bank_name = fields.bank_name.trim()
  const account_holder = fields.account_holder.trim()
  const account_number = fields.account_number.trim()
  if (
    !bank_name ||
    !account_holder ||
    bank_name.length > BANK_NAME_LIMIT ||
    account_holder.length > BANK_NAME_LIMIT
  )
    throw new UserFacingError(
      "Tên ngân hàng và tên chủ tài khoản cần có từ 1 đến 120 ký tự."
    )
  if (!/^[A-Za-z0-9]{1,50}$/.test(account_number))
    throw new UserFacingError("Số tài khoản cần có từ 1 đến 50 chữ cái hoặc chữ số.")
  return { bank_name, account_number, account_holder }
}

export function validateTransferQr(file: Pick<File, "type" | "size">) {
  if (!Object.hasOwn(qrTypes, file.type))
    throw new UserFacingError("Ảnh QR chỉ nhận JPG, PNG hoặc WebP.")
  if (file.size <= 0 || file.size > 10 * 1024 * 1024)
    throw new UserFacingError("Ảnh QR phải lớn hơn 0 và không quá 10 MB.")
  return qrTypes[file.type as keyof typeof qrTypes]
}
