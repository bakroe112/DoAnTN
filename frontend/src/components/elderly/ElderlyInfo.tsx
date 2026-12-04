"use client"

import { UserFacingError } from "@/lib/utils/error-message"
import { useState } from "react"
import {
  Call02Icon,
  Note01Icon,
  UserSquareIcon,
} from "@hugeicons/core-free-icons"
import type {
  ElderlyProfile,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import { updateElderly } from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { ElderlyFormDialog } from "./ElderlyFormDialog"
import { personalDetails } from "./elderly-profile-details"
import { ProfilePanel, ProfileSectionHeader } from "./ProfilePanel"
import styles from "./profile-panel.module.css"

export function ElderlyInfo({
  profile,
  canEdit = false,
  onSaved,
}: {
  profile: ElderlyProfile
  canEdit?: boolean
  onSaved?: (profile: ElderlyProfile) => void
}) {
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)

  async function submit(payload: UpdateElderlyPayload) {
    if (!canEdit) throw new UserFacingError("Chỉ chủ nhóm được thay đổi hồ sơ")
    const updated = await updateElderly(profile.id, payload)
    if (!updated)
      throw new UserFacingError("Không thể lưu thông tin người cao tuổi")
    onSaved?.(updated)
    setSaved(true)
  }

  return (
    <section className={`${styles.workspace} space-y-5`}>
      <ProfileSectionHeader
        title="Thông tin chung"
        actions={
          canEdit && (
            <Button
              onClick={() => {
                setSaved(false)
                setEditing(true)
              }}
            >
              Chỉnh sửa thông tin
            </Button>
          )
        }
      />
      <FeedbackMessage variant="success">
        {saved && "Đã cập nhật thông tin người cao tuổi."}
      </FeedbackMessage>
      <div className={styles.columns}>
        <ProfilePanel title="Thông tin cá nhân" icon={UserSquareIcon}>
          <DetailsList
            layout="list"
            className={styles.fields}
            items={[
              { label: "Họ tên", value: profile.full_name },
              ...personalDetails(profile),
            ]}
          />
        </ProfilePanel>
        <div className="min-w-0 space-y-4">
          <ProfilePanel title="Liên hệ khẩn cấp" icon={Call02Icon}>
            <p className="text-body font-medium wrap-anywhere whitespace-pre-wrap tabular-nums">
              {profile.emergency_contact?.trim() ||
                "Chưa cập nhật liên hệ khẩn cấp."}
            </p>
          </ProfilePanel>
          <ProfilePanel title="Sinh hoạt và ghi chú" icon={Note01Icon}>
            <DetailsList
              layout="list"
              className={styles.fields}
              items={[
                { label: "Thói quen hàng ngày", value: profile.daily_habits },
                { label: "Ghi chú", value: profile.notes },
              ]}
            />
          </ProfilePanel>
        </div>
      </div>
      <ElderlyFormDialog
        open={editing}
        onOpenChange={setEditing}
        groupId={profile.care_group_id}
        elderly={profile}
        disabled={!canEdit}
        onSubmit={submit}
      />
    </section>
  )
}
