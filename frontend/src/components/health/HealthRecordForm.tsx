"use client"

import { useState } from "react"
import type { HealthRecord } from "@/lib/types/health"
import { saveHealthRecord } from "@/lib/services/health"
import { errorMessage } from "@/lib/utils/error-message"
import { Textarea } from "@/src/components/ui/textarea"
import { ConditionEditor } from "./ConditionEditor"
import { AllergyEditor } from "./AllergyEditor"
import {
  HealthMeasurementFields,
  readHealthMeasurements,
  type MeasurementError,
} from "./HealthMeasurementFields"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormActions } from "@/src/components/ui/form-actions"
import { fieldsFor, healthFieldGroups } from "./health-fields"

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
  const [initialMeasurements] = useState(record.profile)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [allergyError, setAllergyError] = useState<string | null>(null)
  const [measurementError, setMeasurementError] = useState<MeasurementError | null>(null)
  async function save(form: HTMLFormElement) {
    if (busy || !canEdit) return
    setError(null)
    setAllergyError(null)
    const { measurements, error: invalidMeasurement } = readHealthMeasurements(new FormData(form))
    setMeasurementError(invalidMeasurement ?? null)
    if (invalidMeasurement) {
      const input = form.elements.namedItem(invalidMeasurement.field)
      if (input instanceof HTMLInputElement) input.focus()
      return
    }
    if (
      value.profile.allergy_status === "known" &&
      !value.profile.allergies.length
    ) {
      setAllergyError(
        "Vui lòng nhập ít nhất một dị ứng hoặc đổi tình trạng dị ứng."
      )
      return
    }
    setBusy(true)
    try {
      await saveHealthRecord(
        value.profile.elderly_id,
        { ...value, profile: { ...value.profile, ...measurements } },
        initialMeasurements
      )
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
        void save(e.currentTarget)
      }}
    >
      {!canEdit && (
        <FeedbackMessage variant="info">
          Chưa thể chỉnh sửa hoặc lưu hồ sơ. Thông tin đang nhập vẫn được giữ
          lại.
        </FeedbackMessage>
      )}
      <fieldset disabled={busy || !canEdit} className="space-y-6">
        <HealthMeasurementFields
          measurements={initialMeasurements}
          error={measurementError}
          onChange={() => setMeasurementError(null)}
        />
        <div className="space-y-2 card-background rounded-card border bg-card p-4 sm:p-5">
          <AllergyEditor
            profile={value.profile}
            onChange={(profile) => {
              setValue({ ...value, profile })
              setAllergyError(null)
            }}
          />
          <FeedbackMessage>{allergyError}</FeedbackMessage>
        </div>
        <div className="card-background rounded-card border bg-card p-4 sm:p-5">
          <ConditionEditor
            elderlyId={record.profile.elderly_id}
            conditions={value.conditions}
            onChange={(conditions) => setValue({ ...value, conditions })}
          />
        </div>
        {Object.entries(healthFieldGroups).map(([group, section]) => (
          <section
            key={group}
            className="space-y-4 card-background rounded-card border bg-card p-4 sm:p-5"
          >
            <h3 className="text-lg font-semibold">{section.label}</h3>
            <div
              className={group === "care" ? "" : "grid gap-4 sm:grid-cols-2"}
            >
              {fieldsFor(section.keys).map(([key, label]) => (
                <FormField key={key} label={label}>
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
          </section>
        ))}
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
