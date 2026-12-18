import { isAuthError } from "@supabase/supabase-js"

export const PASSWORD_REQUIREMENTS = "Ít nhất 8 ký tự, có 1 chữ hoa và 1 chữ số."

export function passwordChecks(password: string) {
  return [
    [password.length >= 8, "Ít nhất 8 ký tự"],
    [/[A-Z]/.test(password), "Ít nhất 1 chữ hoa"],
    [/[0-9]/.test(password), "Ít nhất 1 chữ số"],
  ] as const
}

export function passwordError(error: unknown, action: "request" | "update") {
  if (isAuthError(error)) {
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return "Có quá nhiều yêu cầu. Vui lòng thử lại sau."
    }
    if (action === "update") {
      const code: string | undefined = error.code
      switch (code) {
        case "invalid_credentials":
        case "current_password_invalid":
          return "Mật khẩu hiện tại không đúng."
        case "same_password":
          return "Vui lòng chọn mật khẩu khác mật khẩu hiện tại."
        case "weak_password":
          return "Mật khẩu chưa đáp ứng yêu cầu. Vui lòng chọn mật khẩu mạnh hơn."
        case "reauthentication_needed":
          return "Vui lòng đăng nhập lại rồi thử đổi mật khẩu."
      }
    }
  }
  return action === "request"
    ? "Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại."
    : "Không thể lưu mật khẩu. Vui lòng thử lại."
}
