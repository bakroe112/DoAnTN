"use client"

//  MemberList - hien thi danh sach thanhVien voi actions cho owner

import {
  PauseIcon,
  PlayIcon,
  UserMinus01Icon,
} from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { CareGroupMember, MemberStatus } from "@/lib/types/care-group"
import { updateMemberStatus, removeMember } from "@/lib/services/care-group"
import { Badge } from "@/src/components/ui/badge"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import { useState } from "react"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import { EmptyState } from "@/src/components/ui/resource-state"
import { errorMessage } from "@/lib/utils/error-message"
import { MemberProfileDialog } from "./MemberProfileDialog"
import { MemberCarePermissions } from "./MemberCarePermissions"
import styles from "./care-group.module.css"

interface MemberListProps {
  members: CareGroupMember[]
  isOwner: boolean
  onRefresh: () => void
}

export function MemberList({ members, isOwner, onRefresh }: MemberListProps) {
  const [actionError, setActionError] = useState<string | null>(null)
  const showErrorToast = useErrorToast()
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<CareGroupMember | null>(null)

  async function handleSuspend(memberId: string, currentStatus: MemberStatus) {
    if (busy) return
    setBusy(true)
    const newStatus: MemberStatus =
      currentStatus === "active" ? "suspended" : "active"
    try {
      await updateMemberStatus(memberId, newStatus)
      onRefresh()
    } catch (err) {
      showErrorToast(
        newStatus === "suspended"
          ? "Không thể tạm ngưng thành viên"
          : "Không thể kích hoạt lại thành viên",
        errorMessage(err, "Vui lòng thử lại.")
      )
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

  if (!members.length) {
    return (
      <Card className="p-4">
        <EmptyState description="Chưa có thành viên nào." />
      </Card>
    )
  }

  return (
    <>
      <div className={styles.memberGrid}>
        {members.map((member) => {
          const name = member.profile?.full_name?.trim() || "Thành viên"
          const active = member.status === "active"
          return (
            <article
              key={member.id}
              aria-label={name}
              className={styles.memberCard}
            >
              <h3 className={styles.memberTitle}>
                <MemberProfileDialog member={member} name={name} />
              </h3>
              <div className={styles.memberBody}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={member.role === "owner" ? "default" : "secondary"}
                  >
                    {member.role === "owner" ? "Chủ nhóm" : "Người chăm sóc"}
                  </Badge>
                  <Badge variant={active ? "success" : "warning"}>
                    {active ? "Hoạt động" : "Tạm ngưng"}
                  </Badge>
                </div>
                {member.relationship?.trim() && (
                  <DetailsList
                    layout="list"
                    className="mt-3"
                    items={[
                      { label: "Mối quan hệ", value: member.relationship },
                    ]}
                  />
                )}
              </div>
              {isOwner && member.role !== "owner" && (
                <div className="mx-4 mt-auto flex flex-wrap gap-2 border-t py-3">
                  <MemberCarePermissions
                    member={member}
                    onRefresh={onRefresh}
                  />
                  <IconButton
                    variant={active ? "warning" : "primary-outline"}
                    size="icon-sm"
                    onClick={() => handleSuspend(member.id, member.status)}
                    disabled={busy}
                    icon={active ? PauseIcon : PlayIcon}
                    label={active ? `Tạm ngưng ${name}` : `Kích hoạt ${name}`}
                  />
                  <IconButton
                    variant="destructive-outline"
                    size="icon-sm"
                    onClick={() => {
                      setActionError(null)
                      setRemoving(member)
                    }}
                    disabled={busy}
                    icon={UserMinus01Icon}
                    label={`Loại bỏ ${name}`}
                  />
                </div>
              )}
            </article>
          )
        })}
      </div>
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
    </>
  )
}
