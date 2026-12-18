import { UserFacingError } from "@/lib/utils/error-message"
import { createClient } from "@/lib/supabase/browser"
import { pushEnabled, pushOwner, pushSupported } from "./push-state"

export const chatChannels = ["telegram", "messenger", "whatsapp"] as const
export type ChatChannel = (typeof chatChannels)[number]

export const channelLabels: Record<ChatChannel, string> = {
  telegram: "Telegram",
  messenger: "Messenger",
  whatsapp: "WhatsApp",
}

export type FallLink = {
  id: string
  state: "linked" | "confirm" | "pending"
  label: string | null
  groupIds: string[]
  expiresAt: string | null
}

export type FallSettings = {
  push: boolean
  pushAvailable: boolean
  medicationAvailable?: ChatChannel[]
  medicationEnabled?: Partial<Record<ChatChannel, boolean>>
  available: ChatChannel[]
  links: Partial<Record<ChatChannel, FallLink>>
  groups: { id: string; name: string }[]
}

export type LinkPrompt = { url: string; code?: string }

type Request = {
  action:
    | "status"
    | "push_on"
    | "push_off"
    | "start"
    | "confirm"
    | "disconnect"
    | "groups"
    | "test"
    | "medication_on"
    | "medication_off"
  channel?: ChatChannel
  endpoint?: string | null
  groupIds?: string[]
  linkId?: string
}

export async function fallAlerts<T>(body: Request) {
  const { data, error } = await createClient().functions.invoke<T>(
    "fall-alerts",
    {
      body,
      timeout: 10_000,
    }
  )
  if (error) {
    const context = "context" in error ? error.context : null
    const payload =
      context instanceof Response
        ? await context.json().catch(() => null)
        : null
    throw new UserFacingError(
      typeof payload?.error === "string"
        ? payload.error
        : "Không thể kết nối dịch vụ cảnh báo té ngã."
    )
  }
  if (!data) throw new UserFacingError("Không thể tải cài đặt cảnh báo té ngã.")
  return data
}

export async function fallPushEndpoint(userId: string) {
  if (
    !pushSupported() ||
    Notification.permission !== "granted" ||
    !pushEnabled(userId) ||
    (await pushOwner()) !== userId
  )
    return null
  const worker = await navigator.serviceWorker.getRegistration("/")
  return (await worker?.pushManager.getSubscription())?.endpoint ?? null
}
