"use client"

import { useState } from "react"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"

export function PasswordField({
  id = "password",
  label = "Mật khẩu",
  value,
  onChange,
  disabled,
  newPassword,
}: {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  newPassword?: boolean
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
          className="pr-16"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          disabled={disabled}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        >
          {visible ? "Ẩn" : "Hiện"}
        </button>
      </div>
    </div>
  )
}
