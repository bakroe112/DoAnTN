"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { createClient } from "@/lib/supabase/browser"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingButton } from "@/src/components/ui/loading-button"

export default function Page() {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const [navigating, startNavigation] = useTransition()
  const [error, setError] = useState(false)
  const pending = signingOut || navigating

  async function signOut() {
    if (pending) return
    setSigningOut(true)
    setError(false)
    try {
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      startNavigation(() => router.replace("/auth/signin"))
    } catch {
      setError(true)
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-8">
      <h1 className="text-page-title">Tài khoản đã bị khóa</h1>
      <p>Vui lòng liên hệ quản trị viên để được hỗ trợ mở lại tài khoản.</p>
      <LoadingButton onClick={signOut} pendingLabel={pending ? "Đang đăng xuất" : undefined}>
        Đăng xuất
      </LoadingButton>
      <FeedbackMessage>{error && "Không thể đăng xuất. Vui lòng thử lại."}</FeedbackMessage>
    </main>
  )
}
