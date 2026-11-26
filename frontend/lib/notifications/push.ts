import { UserFacingError } from "@/lib/utils/error-message"
import { createClient } from "@/lib/supabase/browser"
import { lockPush, pushEnabled, pushOwner, pushSupported } from "./push-state"

export async function registerPushWorker() {
  if (!pushSupported()) return null
  await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  })
  return navigator.serviceWorker.ready
}

async function applicationKey() {
  //  Read from the sender so a stale frontend environment cannot select another key.
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-medication-reminder`,
    {
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(10_000),
    }
  )
  if (!response.ok)
    throw new UserFacingError("Không thể tải cấu hình thông báo. Vui lòng thử lại.")
  const { publicKey: value } = await response.json()
  if (typeof value !== "string")
    throw new UserFacingError("Thiếu cấu hình khóa thông báo.")
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (value.length % 4)) % 4)
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
  if (bytes.length !== 65 || bytes[0] !== 4)
    throw new UserFacingError("Khóa thông báo không hợp lệ.")
  return bytes
}

async function removeSubscription(
  registration: ServiceWorkerRegistration,
  userId: string
) {
  //  Stop display first, even if network cleanup fails.
  await pushOwner(null)
  const subscription = await registration.pushManager.getSubscription()
  if (subscription) {
    const endpoint = subscription.endpoint
    if (!(await subscription.unsubscribe()))
      throw new UserFacingError("Không thể hủy đăng ký thông báo. Vui lòng thử lại.")
    const { error } = await createClient()
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", userId)
    //  A revoked local subscription cannot receive pushes; retry stale rows via 410 cleanup.
    if (error) console.warn("Không thể dọn đăng ký push đã hủy trên máy chủ")
  }
  for (const notification of await registration.getNotifications())
    notification.close()
}

export async function disablePush(userId: string, preservePreference = false) {
  if (!pushSupported()) return
  await lockPush(async () => {
    if (!preservePreference)
      localStorage.setItem(`eldercare:push:${userId}`, "off")
    const registration = await navigator.serviceWorker.getRegistration("/")
    if (registration && (await pushOwner()) === userId)
      await removeSubscription(registration, userId)
  })
  window.dispatchEvent(new Event("push-settings-changed"))
}

async function saveSubscription(
  subscription: PushSubscription,
  userId: string
) {
  const supabase = createClient()
  const serialized = subscription.toJSON()
  if (!serialized.keys?.p256dh || !serialized.keys.auth)
    throw new UserFacingError("Thiết bị không tạo được khóa thông báo.")
  const { data, error: lookupError } = await supabase
    .from("push_subscriptions")
    .select("id")
    .eq("endpoint", subscription.endpoint)
    .eq("user_id", userId)
    .maybeSingle()
  if (lookupError) throw lookupError
  const keys = {
    p256dh: serialized.keys.p256dh,
    auth_key: serialized.keys.auth,
  }
  const result = data
    ? await supabase
        .from("push_subscriptions")
        .update(keys)
        .eq("id", data.id)
        .eq("user_id", userId)
    : await supabase
        .from("push_subscriptions")
        .insert({ ...keys, user_id: userId, endpoint: subscription.endpoint })
  if (result.error) throw result.error
}

export async function enablePush(userId: string) {
  if (!pushSupported() || Notification.permission !== "granted")
    throw new UserFacingError("Chưa được cấp quyền thông báo.")
  await lockPush(async () => {
    const registration = await registerPushWorker()
    if (!registration) throw new UserFacingError("Trình duyệt không hỗ trợ thông báo.")
    const owner = await pushOwner()
    if (owner !== userId)
      await removeSubscription(registration, owner ?? userId)
    const key = await applicationKey()
    let subscription = await registration.pushManager.getSubscription()
    if (
      subscription &&
      String(
        new Uint8Array(
          subscription.options.applicationServerKey ?? new ArrayBuffer(0)
        )
      ) !== String(key)
    ) {
      await removeSubscription(registration, userId)
      subscription = null
    }
    subscription ??= await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    })
    try {
      await saveSubscription(subscription, userId)
      //  Auth may have changed while waiting for the browser or network.
      const { data } = await createClient().auth.getUser()
      if (data.user?.id !== userId)
        throw new UserFacingError("Tài khoản đã thay đổi. Vui lòng thử lại.")
      await pushOwner(userId)
      localStorage.setItem(`eldercare:push:${userId}`, "on")
    } catch (error) {
      await removeSubscription(registration, userId)
      throw error
    }
  })
  window.dispatchEvent(new Event("push-settings-changed"))
}

export async function syncPush(userId: string | null) {
  if (!pushSupported()) return
  const owner = await pushOwner()
  if (owner && owner !== userId) await disablePush(owner, true)
  await registerPushWorker()
  if (userId && pushEnabled(userId) && Notification.permission === "granted")
    await enablePush(userId)
  else if (owner === userId && userId) await disablePush(userId, true)
}
