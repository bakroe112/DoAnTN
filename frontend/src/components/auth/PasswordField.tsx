"use client"

import { ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function PasswordField({
  id = "password",
  label = "Mật khẩu",
  value,
  onChange,
  disabled,
  newPassword,
  error,
  description,
}: {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  newPassword?: boolean
  error?: string
  description?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          disabled={disabled}
          autoComplete={newPassword ? "new-password" : "current-password"}
          className="pr-10"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : description ? `${id}-description` : undefined}
        />
        <IconButton
          type="button"
          onClick={() => setVisible(!visible)}
          disabled={disabled}
          className="absolute inset-y-0 right-0 text-muted-foreground"
          variant="ghost"
          icon={visible ? ViewOffIcon : ViewIcon}
          label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        />
      </div>
      <FeedbackMessage id={`${id}-error`}>{error}</FeedbackMessage>
      {description && <p id={`${id}-description`} className="text-sm text-muted-foreground">{description}</p>}
    </div>
  )
}
