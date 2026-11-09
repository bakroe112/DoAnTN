"use client"

import { useState } from "react"
import type { HealthRecord } from "@/lib/types/health"
import { healthTextFields, saveHealthRecord } from "@/lib/services/health"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Textarea } from "@/src/components/ui/textarea"
import { ConditionEditor } from "./ConditionEditor"
import { AllergyEditor } from "./AllergyEditor"

export function HealthRecordForm({
  record,
  canEdit,
  onSaved,
  onCancel,
}: {
  record: HealthRecord
  canEdit: boolean
  onSaved: () => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(record)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function save() {
    if (busy || !canEdit) return
    setError(null)
    if (
      value.profile.allergy_status === "known" &&
      !value.profile.allergies.length
    ) {
      setError("Vui lòng nhập ít nhất một dị ứng hoặc đổi tình trạng dị ứng")
      return
    }
    setBusy(true)
    try {
      await saveHealthRecord(value.profile.elderly_id, value)
      onSaved()
    } catch (cause) {
      setError(errorMessage(cause, "Không thể lưu hồ sơ sức khỏe"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      {!canEdit && (
        <p role="status" className="text-sm text-muted-foreground">
          Chưa thể chỉnh sửa hoặc lưu hồ sơ. Thông tin đang nhập vẫn được giữ
          lại.
        </p>
      )}
      <fieldset disabled={busy || !canEdit} className="space-y-6">
        <ConditionEditor
          elderlyId={record.profile.elderly_id}
          conditions={value.conditions}
          onChange={(conditions) => setValue({ ...value, conditions })}
        />
        <AllergyEditor
          profile={value.profile}
          onChange={(profile) => setValue({ ...value, profile })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {healthTextFields.map(([key, label]) => (
            <label key={key} className="space-y-2 text-sm">
              {label}
              <Textarea
                rows={3}
                value={value.profile[key]}
                onChange={(e) =>
                  setValue({
                    ...value,
                    profile: { ...value.profile, [key]: e.target.value },
                  })
                }
              />
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy || !canEdit}>
          {busy ? "Đang lưu..." : "Lưu hồ sơ sức khỏe"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={onCancel}
        >
          Hủy
        </Button>
      </div>
    </form>
  )
}
