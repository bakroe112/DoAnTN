"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { authFeedback, type AuthFeedback } from "@/lib/auth/errors"
import { AuthLayout } from "@/src/components/auth/AuthLayout"
import { PasswordField } from "@/src/components/auth/PasswordField"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export default function SignInContainerPage() {
  const router = useRouter()
  const params = useSearchParams()
  const redirect = safeRedirect(params.get("redirect"))
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [navigating, startNavigation] = useTransition()
  const loading = submitting || navigating
  const [error, setError] = useState<AuthFeedback | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    setError(null)
    setSubmitting(true)
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
      startNavigation(() => {
        router.replace(redirect)
        router.refresh()
      })
    } catch (reason) {
      setError(authFeedback(reason, "signin"))
    } finally {
      setSubmitting(false)
    }
  }

  const emailError = error?.field === "email" ? error.message : undefined
  const passwordError = error?.field === "password" ? error.message : undefined
  const formError = error
    ? error.field
      ? null
      : error.message
    : params.has("error")
      ? "Không thể xác nhận tài khoản. Vui lòng thử đăng nhập lại hoặc mở liên kết xác nhận mới nhất."
      : null

  return (
    <AuthLayout
      title="Đăng nhập"
      footer="Chưa có tài khoản?"
      href={authLink("signup", redirect)}
      link="Đăng ký ngay"
    >
      <form onSubmit={submit} className="space-y-5">
        {params.get("password") === "updated" && (
          <FeedbackMessage variant="success">
            Mật khẩu đã được đặt lại. Bạn có thể đăng nhập bằng mật khẩu mới.
          </FeedbackMessage>
        )}
        <div className="space-y-2">
          <FormField className="space-y-2" label="Email" htmlFor="email">
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              disabled={loading}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "signin-email-error" : undefined}
            />
          </FormField>
          <FeedbackMessage id="signin-email-error">
            {emailError}
          </FeedbackMessage>
        </div>
        <PasswordField
          value={password}
          onChange={setPassword}
          disabled={loading}
          error={passwordError}
        />
        <div className="text-right">
          <Link
            href={authLink("forgot-password", redirect)}
            className="text-sm font-semibold text-brand-ink underline underline-offset-4"
          >
            Quên mật khẩu?
          </Link>
        </div>
        <FeedbackMessage>{formError}</FeedbackMessage>
        <LoadingButton
          className="mx-auto flex w-full max-w-xs"
          type="submit"
          pendingLabel={loading ? "Đang đăng nhập" : undefined}
        >
          Đăng nhập
        </LoadingButton>
      </form>
    </AuthLayout>
  )
}
