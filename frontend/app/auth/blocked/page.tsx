"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { createClient } from "@/lib/supabase/browser"
import { useResource } from "@/lib/hooks/use-resource"
import { loadOwnDiscipline } from "@/lib/services/community/care-feedback"
import { DisciplineBadge } from "@/src/components/community/CareDiscipline"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingButton } from "@/src/components/ui/loading-button"

export default function Page() {
  const router = useRouter()
  const discipline = useResource("blocked-account", loadOwnDiscipline, "Không thể tải trạng thái kỷ luật.")
  const permanent = discipline.data?.permanent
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
      {permanent ? <DisciplineBadge level={4} /> :
        <p>{discipline.loading ? "Đang kiểm tra trạng thái tài khoản…" : "Liên hệ quản trị viên để được hỗ trợ."}</p>}
      <LoadingButton onClick={signOut} pendingLabel={pending ? "Đang đăng xuất" : undefined}>
        Đăng xuất
      </LoadingButton>
      <FeedbackMessage>{error && "Không thể đăng xuất. Vui lòng thử lại."}</FeedbackMessage>
    </main>
  )
}
