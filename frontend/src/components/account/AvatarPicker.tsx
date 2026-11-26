"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useEffect, useRef, useState } from "react"
import { validateAvatar } from "@/lib/utils/profile-avatar"
import { errorMessage } from "@/lib/utils/error-message"
import { ProfileAvatar } from "./ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function useAvatarSelection() {
  const [selection, setSelection] = useState<{
    file: File
    preview: string
  } | null>(null)
  useEffect(
    () => () => {
      if (selection) URL.revokeObjectURL(selection.preview)
    },
    [selection]
  )
  function select(file: File | null) {
    if (file) validateAvatar(file)
    setSelection(file ? { file, preview: URL.createObjectURL(file) } : null)
  }
  return { file: selection?.file, preview: selection?.preview, select }
}

export function AvatarPicker({
  name,
  src,
  disabled,
  selected,
  onSelect,
}: {
  name: string
  src: string
  disabled: boolean
  selected: boolean
  onSelect: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ProfileAvatar name={name} src={src} className="size-20" />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            {src ? "Đổi ảnh đại diện" : "Thêm ảnh đại diện"}
          </Button>
          {selected && (
            <IconButton
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                setError(null)
                onSelect(null)
              }}
              icon={Cancel01Icon}
              label="Hủy chọn ảnh đại diện"
            />
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-label="Chọn ảnh đại diện"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (!file) return
            setError(null)
            try {
              onSelect(file)
            } catch (cause) {
              setError(
                errorMessage(cause, "Không thể chọn ảnh. Vui lòng thử lại.")
              )
            }
          }}
        />
        <p className="text-xs text-muted-foreground">
          JPG, PNG hoặc WebP, tối đa 5 MB.
        </p>
        <FeedbackMessage>{error}</FeedbackMessage>
        {selected && (
          <FeedbackMessage variant="info" className="text-xs">
            Nhấn Lưu thay đổi để cập nhật ảnh.
          </FeedbackMessage>
        )}
      </div>
    </div>
  )
}
