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
import { Label } from "@/src/components/ui/label"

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
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            disabled={loading}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <PasswordField
          value={password}
          onChange={setPassword}
          disabled={loading}
        />
        {(error || params.has("error")) && (
          <p role="alert" className="text-sm text-destructive">
            {error ??
              "Không thể xác nhận tài khoản. Vui lòng thử đăng nhập lại hoặc mở liên kết xác nhận mới nhất."}
          </p>
        )}
        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </Button>
      </form>
    </AuthLayout>
  )
}
