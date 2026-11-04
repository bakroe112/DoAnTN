"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CaduceusIcon,
  Mail01Icon,
  LockPasswordIcon,
  ViewIcon,
  ViewOffIcon,
  UserAdd01Icon,
  Tick02Icon,
  UserSquareIcon,
} from "@hugeicons/core-free-icons"

export default function SignUpContainerPage() {
  const router = useRouter()
  const supabase = createClient()

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Password strength checks
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
  }
  const allChecks = Object.values(checks).every(Boolean)

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!allChecks) {
      setError("Mật khẩu chưa đáp ứng yêu cầu.")
      return
    }

    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.")
      return
    }

    if (!fullName.trim()) {
      setError("Vui lòng nhập họ tên.")
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
          },
        },
      })

      if (error) {
        setError(error.message)
        return
      }

      setSuccess(true)
    } catch {
      setError("Đã xảy ra lỗi. Vui lòng thử lại.")
    } finally {
      setLoading(false)
    }
  }

  // Success state
  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm text-center flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-risk-low/10 text-risk-low">
              <HugeiconsIcon icon={Tick02Icon} className="size-6" />
            </div>
            <div>
              <h2 className="text-patient-name font-semibold text-foreground">
                Kiểm tra email của bạn
              </h2>
              <p className="text-body text-muted-foreground mt-2">
                Chúng tôi đã gửi một link xác nhận đến{" "}
                <span className="font-medium text-foreground">{email}</span>.
                Vui lòng kiểm tra hộp thư và xác nhận tài khoản.
              </p>
            </div>
            <Link href="/auth/signin">
              <Button variant="outline" size="lg">
                Quay lại đăng nhập
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <HugeiconsIcon icon={CaduceusIcon} className="size-6" />
          </div>
          <div className="text-center">
            <h1 className="text-page-title text-foreground">ElderCare AI</h1>
            <p className="text-meta text-muted-foreground mt-1">
              Tạo tài khoản mới
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <form onSubmit={handleSignUp} className="flex flex-col gap-5">
            {/* Full name */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="full-name">Họ tên</Label>
              <div className="relative">
                <HugeiconsIcon
                  icon={UserSquareIcon}
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                />
                <Input
                  id="full-name"
                  type="text"
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9"
                  required
                  autoComplete="name"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Email */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <HugeiconsIcon
                  icon={Mail01Icon}
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                />
                <Input
                  id="email"
                  type="email"
                  placeholder="ten@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  required
                  autoComplete="email"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <HugeiconsIcon
                  icon={LockPasswordIcon}
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-10"
                  required
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  tabIndex={-1}
                >
                  <HugeiconsIcon
                    icon={showPassword ? ViewOffIcon : ViewIcon}
                    className="size-4"
                  />
                </button>
              </div>

              {/* Password strength */}
              {password.length > 0 && (
                <ul className="flex flex-col gap-1 mt-1">
                  <PasswordCheck ok={checks.length} label="Ít nhất 8 ký tự" />
                  <PasswordCheck ok={checks.uppercase} label="Ít nhất 1 chữ hoa" />
                  <PasswordCheck ok={checks.number} label="Ít nhất 1 chữ số" />
                </ul>
              )}
            </div>

            {/* Confirm password */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-password">Xác nhận mật khẩu</Label>
              <div className="relative">
                <HugeiconsIcon
                  icon={LockPasswordIcon}
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                />
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 pr-10"
                  required
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={
                    showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                  }
                  tabIndex={-1}
                >
                  <HugeiconsIcon
                    icon={showConfirmPassword ? ViewOffIcon : ViewIcon}
                    className="size-4"
                  />
                </button>
              </div>
              {confirmPassword.length > 0 && password !== confirmPassword && (
                <p className="text-meta text-destructive">
                  Mật khẩu không khớp.
                </p>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              size="lg"
              className="mt-1 w-full"
              disabled={loading}
            >
              {loading ? (
                <span className="animate-pulse">Đang tạo tài khoản...</span>
              ) : (
                <>
                  <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
                  Đăng ký
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-meta text-muted-foreground">
          Đã có tài khoản?{" "}
          <Link
            href="/auth/signin"
            className="font-medium text-primary hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  )
}

// Small helper component for password requirement rows
function PasswordCheck({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-meta">
      <span
        className={`flex size-4 items-center justify-center rounded-full transition-colors ${
          ok
            ? "bg-risk-low/15 text-risk-low"
            : "bg-muted text-muted-foreground"
        }`}
      >
        <HugeiconsIcon icon={Tick02Icon} className="size-2.5" />
      </span>
      <span className={ok ? "text-foreground" : "text-muted-foreground"}>
        {label}
      </span>
    </li>
  )
}
