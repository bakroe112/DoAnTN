"use client"

import { useRef, useState, type ReactNode } from "react"
import { Camera01Icon, MinusSignIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { deleteElderly, updateElderlyAvatar } from "@/lib/services/care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { AVATAR_MIME_TYPES } from "@/lib/utils/profile-avatar"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { PageHeader } from "@/src/components/ui/page-header"
import styles from "./elderly-detail.module.css"

export function ElderlyProfileHeader({
  profile,
  onDeleted,
  onAvatarSaved,
  as = "h1",
  actions,
}: {
  profile: ElderlyProfile
  onDeleted?: () => void
  onAvatarSaved?: () => void
  as?: "h1" | "h2"
  actions?: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const uploading = useRef(false)
  const [feedback, setFeedback] = useState<{
    variant: "info" | "error"
    message: string
  } | null>(null)
  const busy = feedback?.variant === "info"
  const avatarLabel = profile.avatar_url
    ? "Đổi ảnh đại diện"
    : "Thêm ảnh đại diện"

  async function saveAvatar(file: File) {
    if (!onAvatarSaved || uploading.current) return
    uploading.current = true
    setFeedback({ variant: "info", message: "Đang cập nhật ảnh đại diện..." })
    try {
      await updateElderlyAvatar(profile.id, file)
      onAvatarSaved()
      setFeedback(null)
    } catch (reason) {
      setFeedback({
        variant: "error",
        message: errorMessage(
          reason,
          "Không thể cập nhật ảnh đại diện. Vui lòng thử lại."
        ),
      })
    } finally {
      uploading.current = false
    }
  }

  const avatar = (
    <ProfileAvatar
      name={profile.full_name}
      src={profile.avatar_url}
      className={styles.portrait}
    />
  )

  return (
    <>
      <PageHeader
        as={as}
        title={profile.full_name}
        description={
          profile.date_of_birth
            ? `Ngày sinh ${profile.date_of_birth.split("-").reverse().join("/")}`
            : "Hồ sơ người cao tuổi"
        }
        leading={
          onAvatarSaved ? (
            <div>
              <Button
                type="button"
                variant="ghost"
                className="relative size-auto rounded-full border-0 p-0"
                aria-label={avatarLabel}
                title={avatarLabel}
                aria-busy={busy}
                aria-disabled={busy}
                onClick={() => {
                  if (!uploading.current) input.current?.click()
                }}
              >
                {avatar}
                <span className="absolute right-0 bottom-0 rounded-full border border-border bg-card p-1 text-foreground">
                  <HugeiconsIcon icon={Camera01Icon} aria-hidden="true" />
                </span>
              </Button>
              <input
                ref={input}
                type="file"
                accept={AVATAR_MIME_TYPES.join(",")}
                hidden
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ""
                  if (file) void saveAvatar(file)
                }}
              />
            </div>
          ) : (
            avatar
          )
        }
        actions={
          onDeleted ? (
            <DeleteElderlyButton profile={profile} onDeleted={onDeleted} />
          ) : actions
        }
        className={styles.identity}
        descriptionClassName="tabular-nums"
      />
      <FeedbackMessage variant={feedback?.variant}>
        {feedback?.message}
      </FeedbackMessage>
    </>
  )
}

function DeleteElderlyButton({
  profile,
  onDeleted,
}: {
  profile: ElderlyProfile
  onDeleted: () => void
}) {
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    if (deleting) return
    setDeleting(true)
    setError(null)
    try {
      await deleteElderly(profile.id)
      setOpen(false)
      onDeleted()
    } catch (reason) {
      setError(errorMessage(reason, "Không thể xóa hồ sơ"))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setError(null)
        setOpen(nextOpen)
      }}
      title="Xác nhận xóa hồ sơ"
      description={
        <>Bạn có chắc chắn muốn xóa hồ sơ &quot;{profile.full_name}&quot;?</>
      }
      confirmLabel="Xóa hồ sơ"
      busyLabel="Đang xóa..."
      busy={deleting}
      error={error}
      onConfirm={remove}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className={`${styles.profileAction} ${styles.deleteProfile}`}
          aria-label="Xóa người cao tuổi"
          title="Xóa người cao tuổi"
        >
          <HugeiconsIcon icon={MinusSignIcon} aria-hidden="true" />
        </Button>
      }
    />
  )
}
