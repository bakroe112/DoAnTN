import { Suspense } from "react"
import SignInContainerPage from "@/src/components/pages/SignIn/page"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Đăng nhập - ElderCare AI",
  description: "Đăng nhập vào hệ thống ElderCare AI",
  robots: {
    index: false,
    follow: false,
  },
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInContainerPage />
    </Suspense>
  )
}
