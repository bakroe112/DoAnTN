import { Suspense } from "react"
import SignInContainerPage from "@/src/components/pages/SignIn/page"
import { LoadingState } from "@/src/components/ui/resource-state"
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
    <Suspense fallback={<LoadingState className="min-h-dvh">Đang mở trang đăng nhập</LoadingState>}>
      <SignInContainerPage />
    </Suspense>
  )
}
