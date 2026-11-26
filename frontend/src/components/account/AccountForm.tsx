"use client"

import { useRef, useState, type FormEvent } from "react"
import type { User } from "@supabase/supabase-js"
import type { Profile } from "@/lib/types/care-group"
import { updateMyProfile } from "@/lib/services/care-group"
import { PROFILE_UPDATED_EVENT } from "@/lib/hooks/use-current-profile"
import { errorMessage } from "@/lib/utils/error-message"
import { AvatarPicker, useAvatarSelection } from "./AvatarPicker"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function AccountForm({
  user,
  profile,
  displayName,
  avatarUrl,
}: {
  user: User
  profile: Profile | null
  displayName: string
  avatarUrl: string
}) {
  const [name, setName] = useState(profile?.full_name || displayName)
  const [phone, setPhone] = useState(profile?.phone ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const submitting = useRef(false)
  const avatar = useAvatarSelection()

  function clearFeedback() {
    setError(null)
    setSuccess(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    clearFeedback()
    if (!name.trim()) {
      setNameError("Vui lòng nhập họ tên.")
      return
    }
    submitting.current = true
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
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <Card className="p-4 sm:p-6">
      <form onSubmit={submit} className="space-y-5" aria-busy={saving}>
        <div className="space-y-4">
          <div>
            <h2 className="font-semibold">Thông tin cá nhân</h2>
            <p className="text-sm text-muted-foreground">
              Thành viên cùng nhóm chăm sóc có thể xem họ tên và số điện thoại
              của bạn.
            </p>
          </div>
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
        </div>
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
        <div className="space-y-2">
          <Label htmlFor="account-email">Email đăng nhập</Label>
          <Input
            id="account-email"
            type="email"
            value={user.email ?? ""}
            readOnly
            aria-describedby="account-email-description"
            className="bg-muted/50"
          />
          <p
            id="account-email-description"
            className="text-xs text-muted-foreground"
          >
            Email đăng nhập chỉ hiển thị tại đây và không thể chỉnh sửa trên
            trang này.
          </p>
        </div>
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
    </Card>
  )
}
