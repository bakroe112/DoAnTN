import { isAuthError } from "@supabase/supabase-js"

export type AuthFeedback = {
  message: string
  field?: "email" | "password"
}

export function authFeedback(
  error: unknown,
  action: "signin" | "signup"
): AuthFeedback {
  if (isAuthError(error)) {
    if (action === "signin") {
      if (
        error.code === "invalid_credentials" ||
        error.code === "user_not_found" ||
        (!error.code && error.message === "Invalid login credentials")
      ) {
        return {
          field: "password",
          message: "Tài khoản hoặc mật khẩu không đúng.",
        }
      }
      if (error.code === "email_not_confirmed") {
        return {
          field: "email",
          message: "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.",
        }
      }
    } else {
      switch (error.code) {
        case "email_exists":
        case "user_already_exists":
          return {
            field: "email",
            message: "Email này đã được sử dụng. Bạn có thể đăng nhập.",
          }
        case "email_address_invalid":
          return { field: "email", message: "Địa chỉ email không hợp lệ." }
        case "weak_password":
          return {
            field: "password",
            message:
              "Mật khẩu chưa đáp ứng yêu cầu. Vui lòng chọn mật khẩu mạnh hơn.",
          }
        case "signup_disabled":
          return { message: "Đăng ký tài khoản hiện không khả dụng." }
      }
    }
    if (
      error.status === 429 ||
      error.code === "over_request_rate_limit" ||
      error.code === "over_email_send_rate_limit"
    ) {
      return { message: "Có quá nhiều yêu cầu. Vui lòng thử lại sau." }
    }
  }
  return {
    message:
      action === "signin"
        ? "Không thể đăng nhập. Vui lòng thử lại."
        : "Không thể đăng ký. Vui lòng thử lại.",
  }
}
