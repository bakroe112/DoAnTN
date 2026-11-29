"use client"

import { CARE_SKILLS, SHIFTS, WEEKDAYS } from "@/lib/community/constants"
import { Input } from "@/src/components/ui/input"
import { FormField } from "@/src/components/ui/form-field"
import { NativeSelect } from "@/src/components/ui/native-select"

export interface DirectoryFilter {
  skill: string
  years: string
  maxRate: string
  unit: string
  slot: string
}
export const defaultDirectoryFilter: DirectoryFilter = { skill: "", years: "", maxRate: "", unit: "shift", slot: "" }
export function DirectoryFilters({
  value,
  onChange,
}: {
  value: DirectoryFilter
  onChange: (v: DirectoryFilter) => void
}) {
  const set = (key: keyof DirectoryFilter, next: string) => onChange({ ...value, [key]: next })
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <FormField label="Kỹ năng">
        <NativeSelect value={value.skill} onChange={(e) => set("skill", e.target.value)}>
          <option value="">Tất cả kỹ năng</option>
          {Object.entries(CARE_SKILLS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Kinh nghiệm tối thiểu">
        <Input type="number" min={0} max={100} value={value.years} onChange={(e) => set("years", e.target.value)} />
      </FormField>
      <FormField label="Giá tối đa (VNĐ)">
        <Input type="number" min={1} value={value.maxRate} onChange={(e) => set("maxRate", e.target.value)} />
      </FormField>
      <FormField label="Đơn vị giá">
        <NativeSelect value={value.unit} onChange={(e) => set("unit", e.target.value)}>
          <option value="shift">Theo ca</option>
          <option value="hour">Theo giờ</option>
        </NativeSelect>
      </FormField>
      <FormField label="Ca cần chăm sóc">
        <NativeSelect value={value.slot} onChange={(e) => set("slot", e.target.value)}>
          <option value="">Tất cả ca</option>
          {WEEKDAYS.flatMap((day, i) =>
            Object.entries(SHIFTS).map(([k, v]) => (
              <option key={`${i}:${k}`} value={`${i + 1}:${k}`}>
                {day} · {v}
              </option>
            ))
          )}
        </NativeSelect>
      </FormField>
    </div>
  )
}
