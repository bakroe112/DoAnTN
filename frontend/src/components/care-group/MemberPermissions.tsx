"use client"

import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Medicine02Icon, UserGroupIcon } from "@hugeicons/core-free-icons"
import type { CareGroupMember } from "@/lib/types/care-group"
import { useResource } from "@/lib/hooks/use-resource"
import { getServiceClient } from "@/lib/services/client"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Badge } from "@/src/components/ui/badge"
import {
  PersistentDialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { SwitchField } from "@/src/components/ui/switch-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { DialogActions } from "@/src/components/ui/form-actions"
import { MemberCameraPermissions, loadCameraPermissions } from "./MemberCameraPermissions"

export function MemberPermissions({
  member,
  onRefresh,
}: {
  member: CareGroupMember
  onRefresh: () => void
}) {
  const [open, setOpen] = useState(false)
  const [health, setHealth] = useState<boolean | null>(null)
  const [medications, setMedications] = useState<boolean | null>(null)
  const [cameraDraft, setCameraDraft] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const name = member.profile?.full_name?.trim() || "Thành viên"
  const permissions = useResource(open ? member.id : null, loadCameraPermissions, "Không thể tải quyền xem camera")
  const cameraError = permissions.error ?? permissions.refreshError
  const cameras = permissions.data ?? []
  const cameraChanges = cameras.filter(({ camera_id, can_view_live }) =>
    cameraDraft[camera_id] !== undefined && cameraDraft[camera_id] !== can_view_live
  )
  const healthChange = health === member.can_edit_health ? null : health
  const medicationsChange = medications === member.can_manage_medications ? null : medications
  const hasChanges = healthChange !== null || medicationsChange !== null || cameraChanges.length > 0
  const canSave = hasChanges && !permissions.refreshing && !(cameraError && cameraChanges.length)

  function changeOpen(nextOpen: boolean) {
    if (pending.current) return
    if (nextOpen) {
      setHealth(null)
      setMedications(null)
      setCameraDraft({})
      permissions.refresh()
    }
    setError(null)
    setOpen(nextOpen)
  }

  async function save() {
    if (pending.current || !canSave) return
    pending.current = true
    setBusy(true)
    setError(null)
    try {
      const { error } = await getServiceClient().rpc(
        "update_member_permissions",
        {
          p_member_id: member.id,
          p_health: healthChange,
          p_medications: medicationsChange,
          p_grant_ids: cameraChanges.filter(({ camera_id }) => cameraDraft[camera_id]).map(({ camera_id }) => camera_id),
          p_revoke_ids: cameraChanges.filter(({ camera_id }) => !cameraDraft[camera_id]).map(({ camera_id }) => camera_id),
        }
      )
      if (error) throw error
      window.dispatchEvent(new Event("care-permissions-changed"))
      onRefresh()
      setOpen(false)
    } catch (cause) {
      setError(errorMessage(cause, "Không thể cập nhật quyền"))
      permissions.refresh()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <PersistentDialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="secondary-outline"
            size="sm"
            aria-label={`Phân quyền thành viên ${name}`}
          />
        }
      >
        <HugeiconsIcon
          icon={UserGroupIcon}
          className="size-4"
          aria-hidden="true"
        />
        Phân quyền thành viên
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-lg gap-0 overflow-y-auto p-0 shadow-xl">
        <DialogHeader className="border-b bg-primary/5 px-6 pt-6 pb-5 text-left">
          <DialogTitle className="text-xl">Phân quyền thành viên</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <div className="space-y-4 p-6">
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
              <ProfileAvatar
                name={name}
                src={member.profile?.avatar_url}
                className="size-11"
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {member.relationship || "Người chăm sóc"}
                </p>
              </div>
              <Badge
                variant={member.status === "active" ? "success" : "warning"}
                className="shrink-0"
              >
                {member.status === "active" ? "Hoạt động" : "Tạm ngưng"}
              </Badge>
            </div>
            <fieldset disabled={busy} className="space-y-3">
              <legend className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Chăm sóc
              </legend>
              <SwitchField
                title="Sửa hồ sơ sức khỏe"
                description="Cập nhật bệnh lý, dị ứng, tiền sử và thói quen sinh hoạt."
                icon={UserGroupIcon}
                checked={health ?? member.can_edit_health}
                disabled={busy}
                onCheckedChange={setHealth}
              />
              <SwitchField
                title="Quản lý thuốc và kế hoạch dùng"
                description="Thêm, chỉnh sửa thuốc, lịch uống và trạng thái điều trị."
                icon={Medicine02Icon}
                checked={medications ?? member.can_manage_medications}
                disabled={busy}
                onCheckedChange={setMedications}
              />
            </fieldset>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Quyền áp dụng cho mọi người cao tuổi trong nhóm. Thành viên vẫn
              được xem hồ sơ và ghi nhận uống thuốc khi chưa được cấp quyền
              chỉnh sửa.
            </p>
            <MemberCameraPermissions
              cameras={cameras}
              loading={permissions.refreshing}
              error={cameraError}
              retry={permissions.refresh}
              draft={cameraDraft}
              disabled={busy}
              onChange={(id, checked) => setCameraDraft((current) => ({ ...current, [id]: checked }))}
            />
            {member.status === "suspended" && (
              <p className="rounded-card border border-risk-medium/30 bg-risk-medium/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-risk-medium">
                Thành viên đang tạm ngưng. Các quyền chỉ có hiệu lực sau khi
                thành viên được kích hoạt lại.
              </p>
            )}
            {error && (
              <FeedbackMessage className="rounded-card border border-destructive/25 bg-destructive/5 p-3">
                {error}
              </FeedbackMessage>
            )}
          </div>
          <DialogActions
            busy={busy}
            disabled={!canSave}
            confirmLabel="Lưu quyền"
            busyLabel="Đang lưu..."
            onCancel={() => changeOpen(false)}
            className="gap-2 border-t bg-muted/30 px-6 py-4 sm:space-x-0"
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
