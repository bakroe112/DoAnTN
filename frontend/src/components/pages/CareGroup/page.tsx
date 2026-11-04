"use client"

//  CareGroupPage - trang quan ly nhom cham soc

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/browser"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCareGroupDetails } from "@/lib/hooks/use-care-group-details"
import { MemberList } from "@/src/components/care-group/MemberList"
import { InviteSection } from "@/src/components/care-group/InviteSection"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UserGroupIcon,
  UserMultipleIcon,
  MailSend01Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

export default function CareGroupContainerPage() {
  const { groups, currentGroup, currentGroupId, switchGroup, loading } =
    useCareGroup()

  const [user, setUser] = useState<{ id: string } | null>(null)
  const isOwner =
    user && currentGroup ? user.id === currentGroup.owner_id : false
  const {
    members, invitations, membersError, invitationsError,
    loading: membersLoading, refresh: loadData,
  } = useCareGroupDetails(currentGroupId, isOwner)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { id: data.user.id } : null)
    })
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40" />
      </div>
    )
  }

  if (groups.length === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Ban chua co nhom cham soc.
          </p>
          <Link href="/">
            <Button variant="outline" className="mt-4">
              Ve Dashboard
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/*  Header */}
      <div className="flex items-center gap-2">
        <HugeiconsIcon
          icon={UserGroupIcon}
          className="size-5 text-muted-foreground"
        />
        <h1 className="text-xl font-semibold text-foreground">
          Quan ly nhom cham soc
        </h1>
      </div>

      {/*  Group selector */}
      {groups.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Nhom:</span>
          <select
            value={currentGroupId ?? ""}
            onChange={(e) => switchGroup(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/*  Group info */}
      {currentGroup && (
        <Card className="p-4">
          <h2 className="text-lg font-semibold text-foreground">
            {currentGroup.name}
          </h2>
          <p className="text-sm text-muted-foreground">
            Tao ngay:{" "}
            {new Date(currentGroup.created_at).toLocaleDateString("vi-VN")}
          </p>
        </Card>
      )}

      {/*  Members */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={UserMultipleIcon}
            className="size-4 text-muted-foreground"
          />
          <h3 className="font-medium text-foreground">Thanh vien</h3>
        </div>
        {membersLoading ? (
          <Skeleton className="h-20" />
        ) : membersError ? (
          <div role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
            <p>{membersError}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={loadData}>
              Thử lại
            </Button>
          </div>
        ) : (
          <MemberList
            members={members}
            isOwner={isOwner}
            onRefresh={loadData}
          />
        )}
      </div>

      {/*  Invite section (owner only) */}
      {isOwner && currentGroupId && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={MailSend01Icon}
              className="size-4 text-muted-foreground"
            />
            <h3 className="font-medium text-foreground">Moi thanh vien</h3>
          </div>
          <Card className="p-4">
            {invitationsError && (
              <p role="alert" className="text-sm text-destructive">{invitationsError}</p>
            )}
            <InviteSection
              groupId={currentGroupId}
              invitations={invitations}
              onRefresh={loadData}
            />
          </Card>
        </div>
      )}

      {/*  Link ve dashboard */}
      <div className="pt-4">
        <Link href="/">
          <Button variant="outline" size="sm">
            Ve Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
