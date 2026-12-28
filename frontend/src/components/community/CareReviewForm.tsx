"use client"

import { useRef, useState } from "react"
import { Attachment01Icon, Cancel01Icon, Download01Icon, FloppyDiskIcon, StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { OwnReview } from "@/lib/types/care-feedback"
import { EVIDENCE_FORMATS, EVIDENCE_LIMIT } from "@/lib/community/care-evidence"
import { openEvidence, saveCareReview, uploadEvidence } from "@/lib/services/community/care-feedback"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { ActionError } from "./CommunityShared"

export function EvidenceFiles({ paths }: { paths: string[] }) {
  const action = useCommunityAction()
  return (
    <div className="space-y-2">
      <ul className="space-y-1" aria-label="Tệp bằng chứng">
        {paths.map((path, index) => (
          <li key={path} className="flex items-center justify-between gap-2 text-sm">
            <span>Bằng chứng {index + 1}</span>
            <IconButton
              icon={Download01Icon}
              label={"Tải bằng chứng " + (index + 1)}
              size="icon-lg"
              variant="ghost"
              className="rounded-full text-muted-foreground"
              disabled={action.busy}
              onClick={() => void action.run(async () => { window.location.assign(await openEvidence(path)) })}
            />
          </li>
        ))}
      </ul>
      <ActionError error={action.error} />
    </div>
  )
}

type Attachment = { key: string; file?: File; path?: string }
export function CareReviewForm({ peer, viewer, initial, onSaved }: {
  peer: string; viewer: string; initial: OwnReview | null; onSaved: () => void
}) {
  const [stars, setStars] = useState(initial?.stars ?? 0)
  const [body, setBody] = useState(initial?.body ?? "")
  const [files, setFiles] = useState<Attachment[]>(() => initial?.evidence.map((path) => ({ key: path, path })) ?? [])
  const [fileError, setFileError] = useState("")
  const fileInput = useRef<HTMLInputElement>(null)
  const action = useCommunityAction()
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault()
      void action.run(async () => {
        const paths: string[] = []
        for (const attachment of files) {
          const path = attachment.path ?? await uploadEvidence(viewer, attachment.file!)
          paths.push(path)
          setFiles((current) => current.map((item) => item.key === attachment.key ? { ...item, path } : item))
        }
        await saveCareReview(peer, stars, body, paths)
        onSaved()
      })
    }}>
      <fieldset className="space-y-2" disabled={action.busy}>
        <legend className="text-sm font-medium">Số sao</legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer">
              <input name="care-stars" type="radio" value={value} checked={stars === value}
                onChange={() => setStars(value)} required className="peer sr-only" />
              <span className="sr-only">{value} sao</span>
              <span className={`grid size-10 place-items-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${value <= stars
                ? "bg-brand-soft text-brand-ink" : "text-muted-foreground hover:bg-surface-secondary"}`}>
                <HugeiconsIcon icon={StarIcon} className={`size-5 ${value <= stars ? "fill-current" : ""}`} aria-hidden />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormField label="Nhận xét (tùy chọn)">
        <Textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} disabled={action.busy} />
      </FormField>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Tệp bằng chứng (tùy chọn)</span>
        <IconButton
          icon={Attachment01Icon}
          label="Thêm tệp bằng chứng"
          size="icon-lg"
          variant="ghost"
          className="rounded-full text-muted-foreground"
          disabled={action.busy || files.length >= 3}
          onClick={() => fileInput.current?.click()}
        />
        <input ref={fileInput} type="file" hidden accept={Object.keys(EVIDENCE_FORMATS).join(",")} multiple disabled={action.busy || files.length >= 3}
          onChange={(event) => {
            const selected = Array.from(event.target.files ?? [])
            event.target.value = ""
            if (selected.length + files.length > 3 || selected.some((file) =>
              !Object.hasOwn(EVIDENCE_FORMATS, file.type) || file.size < 1 || file.size > EVIDENCE_LIMIT)) {
              setFileError("Chọn tối đa 3 tệp JPG, PNG, WebP hoặc PDF, mỗi tệp tối đa 5 MB.")
              return
            }
            setFileError("")
            setFiles((current) => [...current, ...selected.map((file) => ({ key: crypto.randomUUID(), file }))])
          }} />
      </div>
      <p className="text-xs text-muted-foreground">Tối đa 3 tệp, mỗi tệp 5 MB. Chỉ bạn và quản trị viên có thể mở.</p>
      {files.length > 0 && <ul className="space-y-1">
        {files.map((item, index) => <li key={item.key} className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 wrap-anywhere">{item.file?.name ?? "Bằng chứng " + (index + 1)}</span>
          <IconButton
            icon={Cancel01Icon}
            label={"Bỏ tệp " + (index + 1)}
            size="icon-lg"
            variant="ghost"
            className="rounded-full text-muted-foreground"
            disabled={action.busy}
            onClick={() => setFiles((current) => current.filter((file) => file.key !== item.key))}
          />
        </li>)}
      </ul>}
      <ActionError error={fileError || action.error} />
      <LoadingButton type="submit" disabled={!stars} pendingLabel={action.busy ? "Đang lưu đánh giá" : undefined}>
        <HugeiconsIcon icon={FloppyDiskIcon} aria-hidden />
        Lưu đánh giá
      </LoadingButton>
    </form>
  )
}
