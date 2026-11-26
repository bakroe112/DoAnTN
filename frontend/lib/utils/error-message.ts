export class UserFacingError extends Error {}

export const SESSION_EXPIRED_MESSAGE =
  "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại."

export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof UserFacingError) return error.message
  if (!error || typeof error !== "object") return fallback
  if ("name" in error && error.name === "AuthSessionMissingError")
    return SESSION_EXPIRED_MESSAGE
  if (!("code" in error)) return fallback

  switch (error.code) {
    case "42501":
      return "Bạn không có quyền thực hiện thao tác này."
    case "session_not_found":
    case "refresh_token_not_found":
    case "PGRST301":
    case "PGRST303":
      return SESSION_EXPIRED_MESSAGE
    case "EntityTooLarge":
      return "Tệp quá lớn. Vui lòng chọn tệp nhỏ hơn."
    default:
      return fallback
  }
}
