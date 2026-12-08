"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { authFeedback, type AuthFeedback } from "@/lib/auth/errors"
import { GETTING_STARTED_METADATA } from "@/lib/auth/getting-started"
import { AuthLayout } from "@/src/components/auth/AuthLayout"
import { PasswordField } from "@/src/components/auth/PasswordField"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { ButtonLink } from "@/src/components/ui/button-link"
import { AccountRolePicker } from "@/src/components/auth/AccountRolePicker"
import type { AccountRole } from "@/lib/types/caregiver"

type SignUpFeedback = Omit<AuthFeedback, "field"> & {
  field?: AuthFeedback["field"] | "role" | "name" | "confirm"
}

export default function SignUpContainerPage() {
  const router = useRouter()
  const params = useSearchParams()
  const redirect = safeRedirect(params.get("redirect"))
  const [name, setName] = useState("")
  const [role, setRole] = useState<AccountRole | null>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<SignUpFeedback | null>(null)
  const [success, setSuccess] = useState(false)
  const checks = [
    [password.length >= 8, "Ít nhất 8 ký tự"],
    [/[A-Z]/.test(password), "Ít nhất 1 chữ hoa"],
    [/[0-9]/.test(password), "Ít nhất 1 chữ số"],
  ] as const

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    setError(null)
    if (!role) {
      setError({ field: "role", message: "Vui lòng chọn vai trò tài khoản." })
      return
    }
    if (!name.trim()) {
      setError({ field: "name", message: "Vui lòng nhập họ tên." })
      return
    }
    if (!checks.every(([ok]) => ok)) {
      setError({ field: "password", message: "Mật khẩu chưa đáp ứng yêu cầu." })
      return
    }
    if (password !== confirm) {
      setError({ field: "confirm", message: "Mật khẩu xác nhận không khớp." })
      return
    }
    setLoading(true)
    try {
      const callback = new URL("/auth/callback", window.location.origin)
      callback.searchParams.set("next", redirect)
      const { data, error } = await createClient().auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: callback.toString(),
          data: {
            full_name: name.trim(),
            account_role: role,
            [GETTING_STARTED_METADATA]: "pending",
          },
        },
      })
      if (error) throw error
      if (data.session) {
        router.replace(redirect)
        router.refresh()
      } else setSuccess(true)
    } catch (reason) {
      setError(authFeedback(reason, "signup"))
    } finally {
      setLoading(false)
    }
  }

  const fieldError = (field: SignUpFeedback["field"]) =>
    error?.field === field ? error?.message : undefined
  const nameError = fieldError("name")
  const emailError = fieldError("email")

  return (
    <AuthLayout
      title="Đăng ký"
      footer="Đã có tài khoản?"
      href={authLink("signin", redirect)}
      link="Đăng nhập"
    >
      {success ? (
        <div className="space-y-4 text-center">
          <h2 className="text-xl font-semibold">Kiểm tra email của bạn</h2>
          <p className="text-sm text-muted-foreground">
            Mở liên kết xác nhận được gửi đến <strong>{email}</strong> để tiếp
            tục. Sau khi xác nhận, bạn sẽ quay lại luồng đang thực hiện.
          </p>
          <ButtonLink href={authLink("signin", redirect)} variant="outline">
            Quay lại đăng nhập
          </ButtonLink>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <AccountRolePicker
              value={role}
              onChange={setRole}
              disabled={loading}
            />
            <FeedbackMessage>{fieldError("role")}</FeedbackMessage>
          </div>
          <div className="space-y-2">
            <FormField className="space-y-2" label="Họ tên" htmlFor="full-name">
              <Input
                id="full-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
                disabled={loading}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? "signup-name-error" : undefined}
              />
            </FormField>
            <FeedbackMessage id="signup-name-error">
              {nameError}
            </FeedbackMessage>
          </div>
          <div className="space-y-2">
            <FormField className="space-y-2" label="Email" htmlFor="email">
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                disabled={loading}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? "signup-email-error" : undefined}
              />
            </FormField>
            <FeedbackMessage id="signup-email-error">
              {emailError}
            </FeedbackMessage>
          </div>
          <PasswordField
            value={password}
            onChange={setPassword}
            disabled={loading}
            newPassword
            error={fieldError("password")}
          />
          {password && (
            <ul className="space-y-1 text-xs">
              {checks.map(([ok, text]) => (
                <li
                  key={text}
                  className={ok ? "text-risk-low" : "text-muted-foreground"}
                >
                  {ok ? "✓" : "○"} {text}
                </li>
              ))}
            </ul>
          )}
          <PasswordField
            id="confirm-password"
            label="Xác nhận mật khẩu"
            value={confirm}
            onChange={setConfirm}
            disabled={loading}
            newPassword
            error={fieldError("confirm")}
          />
          <FeedbackMessage>{fieldError(undefined)}</FeedbackMessage>
          <LoadingButton
            className="mx-auto flex w-full max-w-xs"
            type="submit"
            pendingLabel={loading ? "Đang tạo tài khoản" : undefined}
          >
            Đăng ký
          </LoadingButton>
        </form>
      )}
    </AuthLayout>
  )
}
