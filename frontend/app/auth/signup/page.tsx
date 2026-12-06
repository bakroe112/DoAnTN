import SignUpContainerPage from "@/src/components/pages/SignUp/page"
import { LoadingState } from "@/src/components/ui/resource-state"
import type { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Đăng ký - ElderCare AI",
  description: "Tạo tài khoản mới trên ElderCare AI",
  robots: {
    index: false,
    follow: false,
  },
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<LoadingState className="min-h-dvh">Đang mở trang đăng ký</LoadingState>}>
      <SignUpContainerPage />
    </Suspense>
  )
}
