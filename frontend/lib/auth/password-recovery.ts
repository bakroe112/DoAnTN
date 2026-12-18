export const RECOVERY_COOKIE = "hestia-password-recovery"
export const RECOVERY_EXPIRED = "Liên kết đã hết hạn hoặc không hợp lệ. Vui lòng yêu cầu liên kết mới."
export const RECOVERY_MAX_AGE = 15 * 60

export function isRecentRecovery(amr: unknown): boolean {
  const now = Math.floor(Date.now() / 1000)
  return Array.isArray(amr) && amr.some((entry) =>
    entry?.method === "recovery" && typeof entry.timestamp === "number" &&
    entry.timestamp <= now && now - entry.timestamp < RECOVERY_MAX_AGE
  )
}
