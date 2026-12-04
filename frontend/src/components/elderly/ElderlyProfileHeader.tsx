"use client"

import { useState } from "react"
import { MinusSignIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { deleteElderly } from "@/lib/services/care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { PageHeader } from "@/src/components/ui/page-header"
import styles from "./elderly-detail.module.css"

export function ElderlyProfileHeader({
  profile,
  onDeleted,
}: {
  profile: ElderlyProfile
  onDeleted?: () => void
}) {
  return (
    <PageHeader
      title={profile.full_name}
      description={
        profile.date_of_birth
          ? `Ngày sinh ${profile.date_of_birth.split("-").reverse().join("/")}`
          : "Hồ sơ người cao tuổi"
      }
      leading={
        <ProfileAvatar
          name={profile.full_name}
          src={profile.avatar_url}
          className={styles.portrait}
        />
      }
      actions={
        onDeleted && (
          <DeleteElderlyButton profile={profile} onDeleted={onDeleted} />
        )
      }
      className={styles.identity}
      descriptionClassName="tabular-nums"
    />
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
