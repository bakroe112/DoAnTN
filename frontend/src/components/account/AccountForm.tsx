"use client"

import { useState, type FormEvent, type RefObject } from "react"
import type { Profile } from "@/lib/types/care-group"
import { updateMyProfile } from "@/lib/services/care-group"
import { PROFILE_UPDATED_EVENT } from "@/lib/hooks/use-current-profile"
import { errorMessage } from "@/lib/utils/error-message"
import { AvatarPicker, useAvatarSelection } from "./AvatarPicker"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function AccountForm({
  profile,
  displayName,
  avatarUrl,
  submittingRef,
}: {
  profile: Profile | null
  displayName: string
  avatarUrl: string
  submittingRef: RefObject<boolean>
}) {
  const [name, setName] = useState(profile?.full_name || displayName)
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const avatar = useAvatarSelection()

  function clearFeedback() {
    setError(null)
    setSuccess(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return
    clearFeedback()
    if (!name.trim()) {
      setNameError("Vui lòng nhập họ tên.")
      return
    }
    submittingRef.current = true
    setSaving(true)
    try {
      const saved = await updateMyProfile(
        { full_name: name, phone },
        avatar.file
      )
      setName(saved.full_name)
      setPhone(saved.phone)
      avatar.select(null)
      setSuccess(true)
      window.dispatchEvent(
        new CustomEvent(PROFILE_UPDATED_EVENT, { detail: saved })
      )
    } catch (reason) {
      setError(
        errorMessage(reason, "Không thể lưu thông tin. Vui lòng thử lại.")
      )
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" aria-busy={saving}>
      <AvatarPicker
        name={name.trim() || displayName}
        src={avatar.preview ?? avatarUrl}
        disabled={saving}
        selected={!!avatar.file}
        onSelect={(file) => {
          clearFeedback()
          avatar.select(file)
        }}
      />
      <FormField className="space-y-2" label="Họ tên" htmlFor="account-name">
        <Input
          id="account-name"
          name="full_name"
          autoComplete="name"
          required
          value={name}
          disabled={saving}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "account-name-error" : undefined}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(null)
            clearFeedback()
          }}
        />
      </FormField>
      <FeedbackMessage id="account-name-error">{nameError}</FeedbackMessage>
      <FormField
        className="space-y-2"
        label="Số điện thoại"
        htmlFor="account-phone"
      >
        <Input
          id="account-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="Chưa cập nhật"
          value={phone}
          disabled={saving}
          onChange={(event) => {
            setPhone(event.target.value)
            clearFeedback()
          }}
        />
      </FormField>
      <FeedbackMessage>{error}</FeedbackMessage>
      {success && (
        <FeedbackMessage variant="success">
          Đã lưu thông tin tài khoản.
        </FeedbackMessage>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? "Đang lưu..." : "Lưu thay đổi"}
      </Button>
    </form>
  )
}
