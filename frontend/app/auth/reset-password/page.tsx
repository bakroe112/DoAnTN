import type { Metadata } from "next"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { RECOVERY_COOKIE } from "@/lib/auth/password-recovery"
import { AuthLayout } from "@/src/components/auth/AuthLayout"
import { PasswordUpdateForm } from "@/src/components/auth/PasswordUpdateForm"

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const next = safeRedirect((await searchParams).redirect)
  const requestLink = authLink("forgot-password", next)
  if (!(await cookies()).has(RECOVERY_COOKIE)) {
    redirect(`${requestLink}&error=recovery_failed`)
  }

  return (
    <AuthLayout title="Đặt lại mật khẩu" footer="" href={requestLink} link="Yêu cầu liên kết mới">
      <PasswordUpdateForm
        signInHref={`${authLink("signin", next)}&password=updated`}
      />
    </AuthLayout>
  )
}
