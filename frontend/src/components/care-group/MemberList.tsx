"use client"

//  MemberList - hien thi danh sach thanhVien voi actions cho owner

import type { CareGroupMember, MemberStatus } from "@/lib/types/care-group"
import { updateMemberStatus, removeMember } from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { Badge } from "@/src/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import { PauseIcon, PlayIcon, Delete02Icon } from "@hugeicons/core-free-icons"
import { useState } from "react"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { EmptyState } from "@/src/components/ui/resource-state"
import { errorMessage } from "@/lib/utils/error-message"
import { MemberProfileDialog } from "./MemberProfileDialog"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { MemberCarePermissions } from "./MemberCarePermissions"

interface MemberListProps {
  members: CareGroupMember[]
  isOwner: boolean
  onRefresh: () => void
}

export function MemberList({ members, isOwner, onRefresh }: MemberListProps) {
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<CareGroupMember | null>(null)

  async function handleSuspend(memberId: string, currentStatus: MemberStatus) {
    if (busy) return
    setBusy(true)
    setActionError(null)
    const newStatus: MemberStatus =
      currentStatus === "active" ? "suspended" : "active"
    try {
      await updateMemberStatus(memberId, newStatus)
      onRefresh()
    } catch (err) {
      setActionError(errorMessage(err, "Không thể cập nhật thành viên"))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(memberId: string) {
    if (busy) return
    setBusy(true)
    setActionError(null)
    try {
      await removeMember(memberId)
      setRemoving(null)
      onRefresh()
    } catch (err) {
      setActionError(errorMessage(err, "Không thể loại bỏ thành viên"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <FeedbackMessage className="rounded-xl bg-destructive/10 px-4 py-3">
        {actionError}
      </FeedbackMessage>
      {!members.length && <EmptyState description="Chưa có thành viên nào." />}
      {members.map((member) => (
        <div
          key={member.id}
          className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-3">
            <ProfileAvatar
              name={member.profile?.full_name || "Chưa cập nhật"}
              src={member.profile?.avatar_url}
              className="size-10"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium break-words text-foreground">
                  {member.profile?.full_name?.trim() || "Thành viên"}
                </span>
                <Badge
                  variant={member.role === "owner" ? "default" : "secondary"}
                >
                  {member.role === "owner" ? "Chủ nhóm" : "Người chăm sóc"}
                </Badge>
                {member.status === "suspended" && (
                  <Badge variant="destructive">Tạm ngưng</Badge>
                )}
              </div>
              {member.relationship && (
                <p className="text-xs break-words text-muted-foreground">
                  {member.relationship}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-1">
            <MemberProfileDialog member={member} />
            {isOwner && member.role !== "owner" && (
              <>
                <MemberCarePermissions member={member} onRefresh={onRefresh} />
                <Button
                  variant={
                    member.status === "active" ? "warning" : "primary-outline"
                  }
                  size="sm"
                  onClick={() => handleSuspend(member.id, member.status)}
                  disabled={busy}
                >
                  <HugeiconsIcon
                    icon={member.status === "active" ? PauseIcon : PlayIcon}
                    className="size-3.5"
                  />
                  {member.status === "active" ? "Tạm ngưng" : "Kích hoạt"}
                </Button>
                <Button
                  variant="destructive-outline"
                  size="sm"
                  onClick={() => {
                    setActionError(null)
                    setRemoving(member)
                  }}
                  disabled={busy}
                  aria-label="Loại bỏ thành viên"
                >
                  <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
                  Loại bỏ
                </Button>
              </>
            )}
          </div>
        </div>
      ))}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(value) => {
          if (!value) {
            setRemoving(null)
            setActionError(null)
          }
        }}
        title="Loại bỏ thành viên"
        description={
          <>
            Loại bỏ &quot;{removing?.profile?.full_name?.trim() || "Thành viên"}
            &quot; khỏi nhóm chăm sóc?
          </>
        }
        confirmLabel="Loại bỏ"
        busy={busy}
        error={actionError}
        onConfirm={() => {
          if (removing) void handleRemove(removing.id)
        }}
      />
    </div>
  )
}
