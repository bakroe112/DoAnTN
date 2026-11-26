import { UserFacingError } from "@/lib/utils/error-message"
import { validateReceiptFile } from "@/lib/payment-receipts"
import type { PaymentReceipt } from "@/lib/types/billing"
import { getServiceClient } from "./client"

export const RECEIPT_BUCKET = "payment-receipts"

async function findReceipt(paymentId: string): Promise<PaymentReceipt | null> {
  const { data, error } = await getServiceClient()
    .from("payment_receipts")
    .select("*")
    .eq("payment_id", paymentId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function attachPaymentReceipt(
  paymentId: string,
  file: File
): Promise<PaymentReceipt> {
  const extension = validateReceiptFile(file)
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer())
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
  const existing = await findReceipt(paymentId)
  if (existing) {
    if (existing.content_hash === hash) return existing
    throw new UserFacingError("Khoản thanh toán này đã có biên lai.")
  }
  const client = getServiceClient()
  const payment = await client
    .from("caregiver_payments")
    .select("id, group_id")
    .eq("id", paymentId)
    .single()
  if (payment.error) throw payment.error
  const path = `${payment.data.group_id}/${paymentId}/${crypto.randomUUID()}.${extension}`
  const storage = client.storage.from(RECEIPT_BUCKET)
  const upload = await storage.upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (upload.error) throw upload.error
  const result = await client
    .from("payment_receipts")
    .insert({
      payment_id: paymentId,
      storage_path: path,
      file_name: file.name,
      mime_type: file.type,
      file_size: file.size,
      content_hash: hash,
    })
    .select("*")
    .single()
  if (!result.error) return result.data
  //  Recover a successful insert whose response was lost, including concurrent retries.
  try {
    const confirmed = await findReceipt(paymentId)
    if (confirmed?.content_hash === hash) {
      if (confirmed.storage_path !== path) await storage.remove([path])
      return confirmed
    }
  } catch {
    //  RLS prevents cleanup from deleting an object already linked to a receipt.
  }
  const cleanup = await storage.remove([path])
  if (cleanup.error)
    throw new UserFacingError(
      "Chưa lưu được biên lai; tệp tải lên chưa được dọn. Vui lòng thử lại."
    )
  throw result.error
}

export async function getPaymentReceiptUrl(paymentId: string): Promise<string> {
  //  Resolve the path under RLS on every open/retry, rather than trusting UI metadata.
  const receipt = await findReceipt(paymentId)
  if (!receipt) throw new UserFacingError("Không tìm thấy biên lai thanh toán.")
  const { data, error } = await getServiceClient()
    .storage.from(RECEIPT_BUCKET)
    .createSignedUrl(receipt.storage_path, 300)
  if (error) throw error
  return data.signedUrl
}
