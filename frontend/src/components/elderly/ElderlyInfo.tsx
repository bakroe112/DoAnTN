"use client"

import { UserFacingError } from "@/lib/utils/error-message"
import { useState } from "react"
import type {
  ElderlyProfile,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import { updateElderly } from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { ElderlyFormDialog } from "./ElderlyFormDialog"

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
    if (!updated) throw new UserFacingError("Không thể lưu thông tin người cao tuổi")
    onSaved?.(updated)
    setSaved(true)
  }

  const genders: Record<string, string> = {
    male: "Nam",
    female: "Nữ",
    other: "Khác",
  }
  const rows = [
    ["Họ tên", profile.full_name],
    ["Ngày sinh", profile.date_of_birth?.split("-").reverse().join("/")],
    ["Giới tính", genders[profile.gender] || profile.gender],
    ["Điện thoại", profile.phone],
    ["Địa chỉ", profile.address],
    ["Liên lạc khẩn cấp", profile.emergency_contact],
    ["Thói quen hàng ngày", profile.daily_habits],
    ["Ghi chú", profile.notes],
  ] as const
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Thông tin chung</h2>
        {canEdit && (
          <Button
            onClick={() => {
              setSaved(false)
              setEditing(true)
            }}
          >
            Chỉnh sửa thông tin
          </Button>
        )}
      </div>
      <FeedbackMessage variant="success">
        {saved && "Đã cập nhật thông tin người cao tuổi."}
      </FeedbackMessage>
      <DetailsList items={rows.map(([label, value]) => ({ label, value }))} />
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
