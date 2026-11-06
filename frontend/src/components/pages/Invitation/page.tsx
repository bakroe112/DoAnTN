"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { useInvitation } from "@/lib/hooks/use-invitation"
import { authLink } from "@/lib/auth/redirect"
import { createClient } from "@/lib/supabase/browser"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { LoadError } from "@/src/components/care-group/GroupState"
import { InvitationStatus } from "@/src/components/invitation/InvitationStatus"

export default function InvitationContainerPage() {
  const { token } = useParams<{ token: string }>()
  const invitation = useInvitation(token)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const redirect = `/invitation/${encodeURIComponent(token)}`

  async function signOut() {
    setSignOutError(null)
    try {
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      invitation.retry()
    } catch (reason) {
      setSignOutError(errorMessage(reason, "Không thể đăng xuất"))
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
            <Button className="mt-4" onClick={signOut}>
              Đăng xuất để đổi tài khoản
            </Button>
          )}
          {signOutError && (
            <p role="alert" className="text-destructive">
              {signOutError}
            </p>
          )}
        </InvitationStatus>
      ) : (
        <Card className="w-full max-w-md p-8 text-center">
          <h1 className="text-xl font-semibold">Bạn được mời tham gia</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {invitation.invitation?.invited_by_name || "Chủ nhóm"} mời bạn tham
            gia nhóm <strong>{invitation.invitation?.group_name}</strong> với
            vai trò người chăm sóc.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Email: {invitation.invitation?.email}
          </p>
          {invitation.actionError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {invitation.actionError}
            </p>
          )}
          {invitation.state === "not_auth" ? (
            <div className="mt-6 flex flex-col gap-2">
              <Link href={authLink("signin", redirect)}>
                <Button className="w-full">Đăng nhập để chấp nhận</Button>
              </Link>
              <Link href={authLink("signup", redirect)}>
                <Button variant="outline" className="w-full">
                  Đăng ký tài khoản mới
                </Button>
              </Link>
            </div>
          ) : (
            <Button
              className="mt-6 w-full"
              onClick={invitation.accept}
              disabled={invitation.accepting}
            >
              {invitation.accepting ? "Đang chấp nhận..." : "Chấp nhận lời mời"}
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}
