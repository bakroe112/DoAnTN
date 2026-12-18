"use client"

import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import { PASSWORD_REQUIREMENTS, passwordChecks, passwordError } from "@/lib/auth/password"
import { authLink } from "@/lib/auth/redirect"
import { createClient } from "@/lib/supabase/browser"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { PasswordField } from "./PasswordField"

export function PasswordUpdateForm({ signInHref }: { signInHref?: string }) {
  const id = useId()
  const [current, setCurrent] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [pending, setPending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [fieldError, setFieldError] = useState<"password" | "confirm" | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError("")
    setFieldError(null)
    setSuccess(false)
    if (!passwordChecks(password).every(([valid]) => valid)) {
      setFieldError("password")
      return
    }
    if (password !== confirm) {
      setFieldError("confirm")
      return
    }

    setPending(true)
    try {
      if (signInHref) {
        const response = await fetch("/auth/reset-password/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        })
        if (response.ok) {
          window.location.replace(signInHref)
        } else {
          const result = await response.json().catch(() => null)
          setError(result?.error ?? passwordError(null, "update"))
        }
        return
      }

      const { error } = await createClient().auth.updateUser({
        password,
        current_password: current,
      })
      if (error) throw error
      setCurrent("")
      setPassword("")
      setConfirm("")
      setSuccess(true)
    } catch (reason) {
      setError(passwordError(reason, "update"))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {!signInHref && (
        <PasswordField
          id={`${id}-current`}
          label="Mật khẩu hiện tại"
          value={current}
          onChange={setCurrent}
          disabled={pending}
        />
      )}
      <PasswordField
        id={`${id}-new`}
        label="Mật khẩu mới"
        value={password}
        onChange={setPassword}
        disabled={pending}
        newPassword
        error={fieldError === "password" ? PASSWORD_REQUIREMENTS : undefined}
        description={fieldError === "password" ? undefined : PASSWORD_REQUIREMENTS}
      />
      <PasswordField
        id={`${id}-confirm`}
        label="Xác nhận mật khẩu mới"
        value={confirm}
        onChange={setConfirm}
        disabled={pending}
        newPassword
        error={fieldError === "confirm" ? "Mật khẩu xác nhận không khớp." : undefined}
      />
      <FeedbackMessage>{error}</FeedbackMessage>
      {success && <FeedbackMessage variant="success">Đã đổi mật khẩu.</FeedbackMessage>}
      <LoadingButton type="submit" pendingLabel={pending ? "Đang lưu" : undefined}>
        {signInHref ? "Lưu mật khẩu mới" : "Đổi mật khẩu"}
      </LoadingButton>
      {!signInHref && (
        <p className="text-sm">
          <Link href={authLink("forgot-password", "/account")} className="text-brand-ink underline underline-offset-4">
            Quên mật khẩu hiện tại?
          </Link>
        </p>
      )}
    </form>
  )
}
