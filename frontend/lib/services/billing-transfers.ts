import { UserFacingError } from "@/lib/utils/error-message"
import { validateTransferQr } from "@/lib/billing-transfers"
import type {
  GroupTransferSettings,
  TransferDetails,
} from "@/lib/types/billing-transfers"
import { getServiceClient } from "./client"

const bucket = "billing-transfer-qr"

export async function getGroupTransferSettings(
  key: string
): Promise<GroupTransferSettings | null> {
  const [groupId, userId] = JSON.parse(key) as [string, string]
  const { data, error } = await getServiceClient()
    .from("billing_transfer_settings")
    .select("bank_account_id, qr_path, revision")
    .eq("group_id", groupId)
    .eq("caregiver_id", userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getTransferDetails(
  key: string
): Promise<TransferDetails | null> {
  const [groupId, caregiverId] = JSON.parse(key) as [string, string]
  const { data, error } = await getServiceClient()
    .rpc("billing_transfer_details", {
      p_group_id: groupId,
      p_caregiver_id: caregiverId,
    })
    .maybeSingle<TransferDetails>()
  if (error) throw error
  return data
}

export async function getTransferQrUrl(path: string, download = false) {
  const extension = path.match(/\.(?:jpe?g|png|webp)$/i)?.[0] ?? ""
  const { data, error } = await getServiceClient()
    .storage.from(bucket)
    .createSignedUrl(
      path,
      120,
      download ? { download: `ma-qr-chuyen-khoan${extension}` } : undefined
    )
  if (error) throw error
  return data.signedUrl
}

export async function saveGroupTransferSettings({
  groupId,
  userId,
  previous,
  accountId,
  qr,
  removeQr,
}: {
  groupId: string
  userId: string
  previous: GroupTransferSettings | null
  accountId: string | null
  qr: File | null
  removeQr: boolean
}): Promise<GroupTransferSettings> {
  const client = getServiceClient()
  const storage = client.storage.from(bucket)
  const oldPath = previous?.qr_path ?? null
  const newPath = qr
    ? `${groupId}/${userId}/${crypto.randomUUID()}.${validateTransferQr(qr)}`
    : null
  if (qr && newPath) {
    const { error } = await storage.upload(newPath, qr, {
      contentType: qr.type,
      upsert: false,
    })
    if (error) {
      await storage.remove([newPath])
      throw error
    }
  }
  const qrPath = newPath ?? (removeQr ? null : oldPath)
  const { data, error } = await client
    .rpc("save_billing_transfer_settings", {
      p_group_id: groupId,
      p_account_id: accountId,
      p_qr_path: qrPath,
      p_revision: previous?.revision ?? null,
    })
    .single<GroupTransferSettings>()

  let saved = data
  if (error) {
    //  A lost response may have committed the change. Storage RLS also protects a linked image from cleanup.
    const current = await getGroupTransferSettings(
      JSON.stringify([groupId, userId])
    ).catch(() => null)
    if (
      current &&
      current.bank_account_id === accountId &&
      current.qr_path === qrPath
    ) {
      saved = current
    } else {
      if (newPath) await storage.remove([newPath])
      if (error.code === "40001")
        throw new UserFacingError(
          "Cài đặt đã thay đổi. Hãy hủy bản chỉnh sửa và tải lại trước khi lưu."
        )
      throw error
    }
  }
  if (!saved) throw new UserFacingError("Không nhận được cài đặt vừa lưu.")
  if (oldPath && oldPath !== saved.qr_path) await storage.remove([oldPath])
  return saved
}
