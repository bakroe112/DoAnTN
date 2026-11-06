import SignUpContainerPage from "@/src/components/pages/SignUp/page"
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
    <Suspense>
      <SignUpContainerPage />
    </Suspense>
  )
}
