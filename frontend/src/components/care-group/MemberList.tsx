"use client"

//  MemberList - hien thi danh sach thanhVien voi actions cho owner

import type { CareGroupMember, MemberStatus } from "@/lib/types/care-group"
import { updateMemberStatus, removeMember } from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { Badge } from "@/src/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UserIcon,
  PauseIcon,
  PlayIcon,
  Delete02Icon,
} from "@hugeicons/core-free-icons"
import { useState } from "react"

interface MemberListProps {
  members: CareGroupMember[]
  isOwner: boolean
  onRefresh: () => void
}

export function MemberList({ members, isOwner, onRefresh }: MemberListProps) {
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleSuspend(memberId: string, currentStatus: MemberStatus) {
    const newStatus: MemberStatus =
      currentStatus === "active" ? "suspended" : "active"
    try {
      await updateMemberStatus(memberId, newStatus)
      onRefresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Co loi xay ra")
    }
  }

  async function handleRemove(memberId: string) {
    if (!confirm("Ban co chac chan muon xoa thanhVien nay?")) return
    try {
      await removeMember(memberId)
      onRefresh()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Co loi xay ra")
    }
  }

  if (members.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        {actionError && (
          <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {actionError}
          </div>
        )}
        <p className="text-sm text-muted-foreground">Chưa có thành viên nào.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {actionError && (
        <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}
      {members.map((member) => (
        <div
          key={member.id}
          className="flex items-center justify-between rounded-xl border border-border p-3"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <HugeiconsIcon icon={UserIcon} className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">
                  {member.profile?.full_name?.trim() || "Thành viên"}
                </span>
                <Badge
                  variant={
                    member.role === "owner" ? "default" : "secondary"
                  }
                >
                  {member.role === "owner" ? "Chu nhom" : "Nguoi cham soc"}
                </Badge>
                {member.status === "suspended" && (
                  <Badge variant="destructive">Tam ngung</Badge>
                )}
              </div>
              {member.relationship && (
                <p className="text-xs text-muted-foreground">
                  {member.relationship}
                </p>
              )}
            </div>
          </div>

          {isOwner && member.role !== "owner" && (
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSuspend(member.id, member.status)}
              >
                <HugeiconsIcon
                  icon={
                    member.status === "active" ? PauseIcon : PlayIcon
                  }
                  className="size-3.5"
                />
                {member.status === "active" ? "Tam ngung" : "Kich hoat"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRemove(member.id)}
              >
                <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
