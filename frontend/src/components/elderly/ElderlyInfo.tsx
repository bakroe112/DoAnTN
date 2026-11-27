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
import { Card } from "@/src/components/ui/card"
import { PageHeader } from "@/src/components/ui/page-header"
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
    if (!updated)
      throw new UserFacingError("Không thể lưu thông tin người cao tuổi")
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
    ["Ngày sinh", profile.date_of_birth?.split("-").reverse().join("/"), true],
    ["Giới tính", genders[profile.gender] || profile.gender],
    ["Điện thoại", profile.phone, true],
    ["Địa chỉ", profile.address],
  ] as const
  const careRows = [
    ["Liên lạc khẩn cấp", profile.emergency_contact, true],
    ["Thói quen hàng ngày", profile.daily_habits],
    ["Ghi chú", profile.notes],
  ] as const
  return (
    <section className="space-y-5">
      <PageHeader
        as="h2"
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
      <div className="health-grid grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader as="h3" title="Thông tin cá nhân" />
          <DetailsList
            items={rows.map(([label, value, numeric]) => ({
              label,
              value,
              numeric,
            }))}
          />
        </Card>
        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader as="h3" title="Liên hệ khẩn cấp và chăm sóc" />
          <DetailsList
            layout="list"
            items={careRows.map(([label, value, numeric]) => ({
              label,
              value,
              numeric,
            }))}
          />
        </Card>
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
