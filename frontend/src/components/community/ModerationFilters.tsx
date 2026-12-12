"use client"

import { ENTRY_LABELS, STATUS_LABELS } from "@/lib/community/constants"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Button } from "@/src/components/ui/button"

export interface ModerationFilter {
  kind: string
  reviewStatus: string
  titleSearch: string
}
export const INITIAL_MODERATION_FILTER: ModerationFilter = { kind: "", reviewStatus: "all", titleSearch: "" }

export function ModerationFilters({
  value,
  onChange,
}: {
  value: ModerationFilter
  onChange: (next: ModerationFilter) => void
}) {
  const set = (key: keyof ModerationFilter, next: string) => onChange({ ...value, [key]: next })
  return (
    <div className="space-y-3 card-background rounded-card border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FormField label="Loại nội dung">
          <NativeSelect value={value.kind} onChange={(e) => set("kind", e.target.value)}>
            <option value="">Tất cả nội dung</option>
            {Object.entries(ENTRY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Trạng thái nội dung">
          <NativeSelect value={value.reviewStatus} onChange={(e) => set("reviewStatus", e.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Tìm theo tiêu đề">
          <Input value={value.titleSearch} maxLength={200} onChange={(e) => set("titleSearch", e.target.value)} />
        </FormField>
      </div>
      <Button variant="ghost" onClick={() => onChange(INITIAL_MODERATION_FILTER)}>
        Xóa bộ lọc
      </Button>
    </div>
  )
}
