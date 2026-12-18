import type { Metadata } from "next"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { AuthLayout } from "@/src/components/auth/AuthLayout"
import { PasswordResetRequest } from "@/src/components/auth/PasswordResetRequest"

export const metadata: Metadata = {
  title: "Quên mật khẩu",
  robots: { index: false, follow: false },
}

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; error?: string }>
}) {
  const params = await searchParams
  const next = safeRedirect(params.redirect)
  return (
    <AuthLayout title="Quên mật khẩu" footer="" href={authLink("signin", next)} link="Quay lại đăng nhập">
      <PasswordResetRequest next={next} invalidLink={params.error === "recovery_failed"} />
    </AuthLayout>
  )
}
