"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { errorMessage } from "@/lib/utils/error-message"
import { AuthLayout } from "@/src/components/auth/AuthLayout"
import { PasswordField } from "@/src/components/auth/PasswordField"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export default function SignInContainerPage() {
  const router = useRouter()
  const params = useSearchParams()
  const redirect = safeRedirect(params.get("redirect"))
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) throw error
      router.replace(redirect)
      router.refresh()
    } catch (reason) {
      setError(errorMessage(reason, "Không thể đăng nhập"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Đăng nhập vào tài khoản của bạn"
      footer="Chưa có tài khoản?"
      href={authLink("signup", redirect)}
      link="Đăng ký ngay"
    >
      <form onSubmit={submit} className="space-y-5">
        <FormField className="space-y-2" label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            disabled={loading}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <PasswordField
          value={password}
          onChange={setPassword}
          disabled={loading}
        />
        {(error || params.has("error")) && (
          <FeedbackMessage>
            {error ??
              "Không thể xác nhận tài khoản. Vui lòng thử đăng nhập lại hoặc mở liên kết xác nhận mới nhất."}
          </FeedbackMessage>
        )}
        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </Button>
      </form>
    </AuthLayout>
  )
}
