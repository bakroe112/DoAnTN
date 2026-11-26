"use client"

import { useState } from "react"
import type { HealthRecord } from "@/lib/types/health"
import { healthTextFields, saveHealthRecord } from "@/lib/services/health"
import { errorMessage } from "@/lib/utils/error-message"
import { Textarea } from "@/src/components/ui/textarea"
import { ConditionEditor } from "./ConditionEditor"
import { AllergyEditor } from "./AllergyEditor"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormActions } from "@/src/components/ui/form-actions"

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
  const [allergyError, setAllergyError] = useState<string | null>(null)
  async function save() {
    if (busy || !canEdit) return
    setError(null)
    setAllergyError(null)
    if (
      value.profile.allergy_status === "known" &&
      !value.profile.allergies.length
    ) {
      setAllergyError("Vui lòng nhập ít nhất một dị ứng hoặc đổi tình trạng dị ứng.")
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
        <FeedbackMessage variant="info">
          Chưa thể chỉnh sửa hoặc lưu hồ sơ. Thông tin đang nhập vẫn được giữ
          lại.
        </FeedbackMessage>
      )}
      <fieldset disabled={busy || !canEdit} className="space-y-6">
        <ConditionEditor
          elderlyId={record.profile.elderly_id}
          conditions={value.conditions}
          onChange={(conditions) => setValue({ ...value, conditions })}
        />
        <div className="space-y-2">
          <AllergyEditor
            profile={value.profile}
            onChange={(profile) => {
              setValue({ ...value, profile })
              setAllergyError(null)
            }}
          />
          <FeedbackMessage>{allergyError}</FeedbackMessage>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {healthTextFields.map(([key, label]) => (
            <FormField key={key} className="space-y-2" label={label}>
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
            </FormField>
          ))}
        </div>
      </fieldset>
      <FeedbackMessage>{error}</FeedbackMessage>
      <FormActions
        busy={busy}
        disabled={busy || !canEdit}
        confirmLabel="Lưu hồ sơ sức khỏe"
        busyLabel="Đang lưu..."
        onCancel={onCancel}
        className="flex gap-3"
      />
    </form>
  )
}
