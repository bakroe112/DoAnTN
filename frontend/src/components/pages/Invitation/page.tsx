"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { useInvitation } from "@/lib/hooks/use-invitation"
import { authLink } from "@/lib/auth/redirect"
import { createClient } from "@/lib/supabase/browser"
import { errorMessage } from "@/lib/utils/error-message"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { InvitationStatus } from "@/src/components/invitation/InvitationStatus"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { ButtonLink } from "@/src/components/ui/button-link"
import { LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"

export default function InvitationContainerPage() {
  const { token } = useParams<{ token: string }>()
  const invitation = useInvitation(token)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const redirect = `/invitation/${encodeURIComponent(token)}`

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError(null)
    try {
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      invitation.retry()
    } catch (reason) {
      setSignOutError(errorMessage(reason, "Không thể đăng xuất"))
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      {invitation.state === "loading" ? (
        <Skeleton className="h-64 w-full max-w-md" />
      ) : invitation.state === "error" ? (
        <LoadError
          message={invitation.error ?? "Không thể tải lời mời"}
          retry={invitation.retry}
        />
      ) : invitation.state !== "pending" && invitation.state !== "not_auth" ? (
        <InvitationStatus state={invitation.state}>
          {invitation.state === "wrong_email" && (
            <LoadingButton className="mt-4" onClick={signOut} pendingLabel={signingOut ? "Đang đăng xuất" : undefined}>
              Đăng xuất để đổi tài khoản
            </LoadingButton>
          )}
          <FeedbackMessage>{signOutError}</FeedbackMessage>
        </InvitationStatus>
      ) : (
        <Card className="w-full max-w-md p-8 text-center">
          <PageHeader title="Bạn được mời tham gia" />
          <p className="mt-2 text-sm text-muted-foreground">
            {invitation.invitation?.invited_by_name || "Chủ nhóm"} mời bạn tham
            gia nhóm <strong>{invitation.invitation?.group_name}</strong> với
            vai trò người chăm sóc.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Email: {invitation.invitation?.email}
          </p>
          {invitation.actionError && (
            <FeedbackMessage className="mt-4">
              {invitation.actionError}
            </FeedbackMessage>
          )}
          {invitation.state === "not_auth" ? (
            <div className="mt-6 flex flex-col gap-2">
              <ButtonLink
                href={authLink("signin", redirect)}
                className="w-full"
              >
                Đăng nhập để chấp nhận
              </ButtonLink>
              <ButtonLink
                href={authLink("signup", redirect)}
                variant="outline"
                className="w-full"
              >
                Đăng ký tài khoản mới
              </ButtonLink>
            </div>
          ) : (
            <LoadingButton
              className="mt-6 w-full"
              onClick={invitation.accept}
              pendingLabel={invitation.accepting ? "Đang chấp nhận lời mời" : undefined}
            >
              Chấp nhận lời mời
            </LoadingButton>
          )}
        </Card>
      )}
    </div>
  )
}
