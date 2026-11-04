"use client"

//  InvitationPage - trang chap nhan loi moi tham gia care group

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import type { InvitationDetails } from "@/lib/types/care-group"
import { getInvitationByToken, acceptInvitation } from "@/lib/services/care-group"
import { createClient } from "@/lib/supabase/browser"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Mail01Icon,
  Tick02Icon,
  Cancel01Icon,
  Time03Icon,
  Login01Icon,
  UserAdd01Icon,
  CaduceusIcon,
} from "@hugeicons/core-free-icons"

type State = "loading" | "not_found" | "pending" | "expired" | "revoked" | "accepted" | "wrong_email" | "not_auth"

export default function InvitationContainerPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null)
  const [state, setState] = useState<State>("loading")
  const [accepting, setAccepting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      setState("not_found")
      return
    }

    getInvitationByToken(token)
      .then((data) => {
        if (!data) {
          setState("not_found")
          return
        }
        setInvitation(data)

        //  Kiem tra status
        if (data.status === "accepted") {
          setState("accepted")
        } else if (data.status === "expired" || data.expires_at < new Date().toISOString()) {
          setState("expired")
        } else if (data.status === "revoked") {
          setState("revoked")
        } else {
          //  Pending - kiem tra auth
          const supabase = createClient()
          supabase.auth.getUser().then(({ data: { user } }) => {
            if (!user) {
              setState("not_auth")
            } else if (user.email !== data.email) {
              setState("wrong_email")
            } else {
              setState("pending")
            }
          })
        }
      })
      .catch(() => setState("not_found"))
  }, [token])

  async function handleAccept() {
    setAccepting(true)
    setError(null)
    try {
      await acceptInvitation(token)
      setState("accepted")
      setTimeout(() => router.push("/"), 2000)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Khong the chap nhan loi moi"
      )
    } finally {
      setAccepting(false)
    }
  }

  //  Loading
  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Skeleton className="h-64 w-full max-w-md" />
      </div>
    )
  }

  //  Not found
  if (state === "not_found") {
    return <ErrorCard title="Khong tim thay loi moi" message="Link loi moi khong hop le hoac da het han." />
  }

  //  Expired
  if (state === "expired") {
    return (
      <ErrorCard
        title="Loi moi da het han"
        message="Vui long yeu cau chu nhom gui loi moi moi."
        icon={<HugeiconsIcon icon={Time03Icon} className="size-8 text-muted-foreground" />}
      />
    )
  }

  //  Revoked
  if (state === "revoked") {
    return (
      <ErrorCard
        title="Loi moi da bi thu hoi"
        message="Chu nhom da thu hoi loi moi nay."
        icon={<HugeiconsIcon icon={Cancel01Icon} className="size-8 text-muted-foreground" />}
      />
    )
  }

  //  Accepted
  if (state === "accepted") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-risk-low/10 text-risk-low">
            <HugeiconsIcon icon={Tick02Icon} className="size-7" />
          </div>
          <h2 className="text-xl font-semibold">Da tham gia nhom!</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Ban da thanh cong tham gia nhom cham soc. Dang chuyen huong...
          </p>
        </Card>
      </div>
    )
  }

  //  Not authenticated
  if (state === "not_auth") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
            <HugeiconsIcon icon={CaduceusIcon} className="size-7 text-primary" />
          </div>
          <h2 className="text-xl font-semibold">Ban duoc moi tham gia</h2>
          {invitation && (
            <p className="mt-2 text-sm text-muted-foreground">
              Nhom <span className="font-medium">{invitation.group_name}</span>{" "}
              moi ban tham gia voi vai tro nguoi cham soc.
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2">
            <Link href="/auth/signin">
              <Button className="w-full">
                <HugeiconsIcon icon={Login01Icon} className="size-4" />
                Dang nhap de chap nhan
              </Button>
            </Link>
            <Link href="/auth/signup">
              <Button variant="outline" className="w-full">
                <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
                Dang ky tai khoan moi
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  //  Wrong email
  if (state === "wrong_email") {
    return (
      <ErrorCard
        title="Email khong khop"
        message="Loi moi nay danh cho mot email khac. Vui long dang nhap voi email dung."
      />
    )
  }

  //  Pending - ready to accept
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
          <HugeiconsIcon icon={Mail01Icon} className="size-7 text-primary" />
        </div>
        <h2 className="text-xl font-semibold">Ban duoc moi tham gia</h2>
        {invitation && (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {invitation.invited_by_name}
              </span>{" "}
              moi ban tham gia nhom{" "}
              <span className="font-medium text-foreground">
                {invitation.group_name}
              </span>{" "}
              voi vai tro nguoi cham soc.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Email: {invitation.email}
            </p>
          </>
        )}
        {error && (
          <div className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}
        <Button
          className="mt-6 w-full"
          onClick={handleAccept}
          disabled={accepting}
        >
          {accepting ? "Dang chap nhan..." : "Chap nhan loi moi"}
        </Button>
      </Card>
    </div>
  )
}

//  Helper component cho error states
function ErrorCard({
  title,
  message,
  icon,
}: {
  title: string
  message: string
  icon?: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
          {icon ?? (
            <HugeiconsIcon
              icon={Cancel01Icon}
              className="size-8 text-muted-foreground"
            />
          )}
        </div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <Link href="/">
          <Button variant="outline" className="mt-6">
            Ve trang chu
          </Button>
        </Link>
      </Card>
    </div>
  )
}
