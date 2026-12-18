"use client"

import { useEffect, useId, useState } from "react"
import Image from "next/image"
import { ENTRY_IMAGE_ACCEPT, validateEntryImage } from "@/lib/services/community/images"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { EntryImage } from "./EntryImage"

type Props = {
  original?: string | null
  file?: File | null
  onChange: (file: File | null | undefined) => void
  disabled: boolean
}

export function EntryImageField({ original, file, onChange, disabled }: Props) {
  const hint = useId()
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null)
  const [error, setError] = useState("")
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url)
  }, [preview])

  return (
    <div className="space-y-2">
      <FormField label="Ảnh đính kèm">
        <Input
          type="file"
          accept={ENTRY_IMAGE_ACCEPT}
          aria-describedby={hint}
          aria-invalid={Boolean(error)}
          disabled={disabled}
          onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ""
            if (!selected) return
            try {
              validateEntryImage(selected)
              setPreview({ file: selected, url: URL.createObjectURL(selected) })
              onChange(selected)
              setError("")
            } catch (error) {
              setError(errorMessage(error, "Không thể chọn ảnh này."))
            }
          }}
        />
      </FormField>
      <p id={hint} className="text-sm text-muted-foreground">Mỗi bài có thể đính kèm một ảnh JPG, PNG hoặc WebP, tối đa 5 MB.</p>
      {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
      {file && preview?.file === file && (
        <Image src={preview.url} alt="Xem trước ảnh đính kèm" width={288} height={192} unoptimized
          className="h-auto max-h-48 w-auto max-w-[min(100%,18rem)] rounded-lg object-contain" />
      )}
      {original && file === undefined && <EntryImage path={original} alt="Ảnh đang đính kèm" />}
      {(file || (original && file === undefined)) && (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => {
          setError("")
          setPreview(null)
          onChange(file ? undefined : null)
        }}>Bỏ ảnh</Button>
      )}
      {original && file === null && (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange(undefined)}>
          Giữ ảnh hiện tại
        </Button>
      )}
    </div>
  )
}
