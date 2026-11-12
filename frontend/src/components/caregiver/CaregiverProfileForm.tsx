"use client"

import { useRef, useState, type FormEvent } from "react"
import type {
  CaregiverProfile,
  CaregiverProfileDraft,
} from "@/lib/types/caregiver"
import { saveCaregiverProfile } from "@/lib/services/caregiver"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { SkillsInput } from "./SkillsInput"

export function CaregiverProfileForm({
  profile,
}: {
  profile: CaregiverProfile | null
}) {
  const [draft, setDraft] = useState<CaregiverProfileDraft>({
    introduction: profile?.introduction ?? "",
    years_experience: profile?.years_experience ?? 0,
    experience_description: profile?.experience_description ?? "",
    skills: profile?.skills ?? [],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const submitting = useRef(false)
  function change(patch: Partial<CaregiverProfileDraft>) {
    setDraft((previous) => ({ ...previous, ...patch }))
    setSuccess(false)
    setError(null)
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      setDraft(await saveCaregiverProfile(draft))
      setSuccess(true)
    } catch (reason) {
      setError(errorMessage(reason, "Không thể lưu hồ sơ nghề nghiệp"))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4" aria-busy={saving}>
      <FormField
        label="Giới thiệu bản thân (tùy chọn)"
        htmlFor="caregiver-introduction"
      >
        <Textarea
          id="caregiver-introduction"
          value={draft.introduction}
          disabled={saving}
          onChange={(event) => change({ introduction: event.target.value })}
        />
      </FormField>
      <FormField label="Số năm kinh nghiệm" htmlFor="caregiver-years">
        <Input
          id="caregiver-years"
          type="number"
          min={0}
          max={32767}
          step={1}
          value={
            Number.isNaN(draft.years_experience) ? "" : draft.years_experience
          }
          disabled={saving}
          onChange={(event) =>
            change({
              years_experience:
                event.target.value === "" ? 0 : Number(event.target.value),
            })
          }
        />
      </FormField>
      <FormField
        label="Mô tả kinh nghiệm (tùy chọn)"
        htmlFor="caregiver-experience"
      >
        <Textarea
          id="caregiver-experience"
          value={draft.experience_description}
          disabled={saving}
          onChange={(event) =>
            change({ experience_description: event.target.value })
          }
        />
      </FormField>
      <SkillsInput
        skills={draft.skills}
        disabled={saving}
        onChange={(skills) => change({ skills })}
      />
      <FeedbackMessage>{error}</FeedbackMessage>
      {success && (
        <FeedbackMessage variant="success">
          Đã lưu hồ sơ nghề nghiệp.
        </FeedbackMessage>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? "Đang lưu..." : "Lưu hồ sơ nghề nghiệp"}
      </Button>
    </form>
  )
}
