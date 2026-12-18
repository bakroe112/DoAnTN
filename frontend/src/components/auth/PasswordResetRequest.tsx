"use client"

import { useState, type FormEvent } from "react"
import { isAuthError } from "@supabase/supabase-js"
import { passwordError } from "@/lib/auth/password"
import { RECOVERY_EXPIRED } from "@/lib/auth/password-recovery"
import { createClient } from "@/lib/supabase/browser"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { LoadingButton } from "@/src/components/ui/loading-button"

export function PasswordResetRequest({
  next,
  invalidLink,
}: {
  next: string
  invalidLink: boolean
}) {
  const [email, setEmail] = useState("")
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(invalidLink ? RECOVERY_EXPIRED : "")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError("")
    try {
      const callback = new URL("/auth/callback", window.location.origin)
      callback.searchParams.set("flow", "recovery")
      callback.searchParams.set("next", next)
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: callback.toString(),
      })
      if (error) throw error
      setSent(true)
    } catch (reason) {
      if (isAuthError(reason) && ["user_not_found", "email_not_confirmed", "user_banned"].includes(reason.code ?? "")) {
        setSent(true)
      } else {
        setError(passwordError(reason, "request"))
      }
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <FeedbackMessage variant="success">
        Nếu email này đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu.
        Hãy kiểm tra cả thư rác và mở liên kết mới nhất bằng trình duyệt này.
      </FeedbackMessage>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <FormField label="Email đăng ký" htmlFor="recovery-email">
        <Input
          id="recovery-email"
          type="email"
          required
          autoComplete="email"
          disabled={pending}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </FormField>
      <FeedbackMessage>{error}</FeedbackMessage>
      <LoadingButton type="submit" className="w-full" pendingLabel={pending ? "Đang gửi" : undefined}>
        Gửi liên kết đặt lại mật khẩu
      </LoadingButton>
    </form>
  )
}
