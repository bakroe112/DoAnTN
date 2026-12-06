"use client"

import { useId, useRef, type ComponentProps, type ReactNode } from "react"
import { ArrowDown01Icon, Cancel01Icon, FilterHorizontalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { CARE_SKILLS } from "@/lib/community/constants"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/src/components/ui/sheet"
import { RegionFilter } from "./RegionFilter"
import { CareSlotFilter } from "./CareSlotFilter"
import { PriceRangeFilter } from "./PriceRangeFilter"

export interface DirectoryFilter {
  mine: boolean
  region: string
  skill: string
  years: string
  minRate: number
  maxRate: number | null
  unit: string
  slots: string[]
}

export const defaultDirectoryFilter: DirectoryFilter = {
  mine: false,
  region: "",
  skill: "",
  years: "",
  minRate: 0,
  maxRate: null,
  unit: "shift",
  slots: [],
}

const filterField = "h-11 rounded-md bg-card"

export function DirectoryFilters({ value, onChange }: {
  value: DirectoryFilter
  onChange: (patch: Partial<DirectoryFilter>) => void
}) {
  const id = useId()
  const popupContainer = useRef<HTMLDivElement>(null)
  const activeCount = [value.mine, value.region.trim(), value.skill, value.years, value.minRate > 0 || value.maxRate !== null, value.slots.length].filter(Boolean).length

  return (
    <div className="flex justify-end">
      <Sheet>
        <SheetTrigger render={<Button variant="primary-outline" size="lg" className="rounded-full" />}>
          <HugeiconsIcon icon={FilterHorizontalIcon} aria-hidden="true" />
          Bộ lọc
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {activeCount}
            </span>
          )}
        </SheetTrigger>
        <SheetContent
          showCloseButton={false}
          overlayClassName="bg-foreground/25 dark:bg-black/55"
          className="bg-linear-to-b from-card to-background motion-reduce:transition-none data-[side=right]:w-full data-[side=right]:border-0 data-[side=right]:sm:max-w-[36rem]"
        >
          <SheetHeader className="flex-row items-center justify-between border-b px-5 py-4 sm:px-7 sm:py-5">
            <SheetTitle className="text-2xl font-bold tracking-tight sm:text-3xl">Bộ lọc</SheetTitle>
            <SheetClose render={<Button variant="ghost" size="icon-lg" aria-label="Đóng bộ lọc" />}>
              <HugeiconsIcon icon={Cancel01Icon} className="size-6" aria-hidden="true" />
            </SheetClose>
          </SheetHeader>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">
            <FilterGroup title="Hiển thị">
              <div className="flex flex-wrap gap-2">
                <FilterChoice name={`${id}-scope`} checked={!value.mine} onSelect={() => onChange({ mine: false })}>
                  Đã xuất bản
                </FilterChoice>
                <FilterChoice name={`${id}-scope`} checked={value.mine} onSelect={() => onChange({ mine: true })}>
                  Nội dung của tôi
                </FilterChoice>
              </div>
            </FilterGroup>
            <FilterGroup title="Khu vực">
              <RegionFilter
                value={value.region}
                onChange={(region) => onChange({ region })}
                hideLabel
                inputClassName={filterField}
                popupContainer={popupContainer}
              />
            </FilterGroup>
            <FilterGroup title="Kỹ năng">
              <FilterSelect aria-label="Kỹ năng" value={value.skill} onChange={(e) => onChange({ skill: e.target.value })}>
                <option value="">Tất cả kỹ năng</option>
                {Object.entries(CARE_SKILLS).map(([skill, label]) => (
                  <option key={skill} value={skill}>{label}</option>
                ))}
              </FilterSelect>
            </FilterGroup>
            <FilterGroup title="Ca cần chăm sóc">
              <CareSlotFilter value={value.slots} onChange={(slots) => onChange({ slots })} />
            </FilterGroup>
            <FilterGroup title="Kinh nghiệm">
              <FormField label="Kinh nghiệm tối thiểu (năm)">
                <Input className={filterField} type="number" min={0} max={100} value={value.years} onChange={(e) => onChange({ years: e.target.value })} />
              </FormField>
            </FilterGroup>
            <FilterGroup title="Khoảng giá (VNĐ)">
              <PriceRangeFilter minRate={value.minRate} maxRate={value.maxRate} onChange={onChange} />
            </FilterGroup>
            <FilterGroup title="Đơn vị giá">
              <div className="flex flex-wrap gap-2">
                <FilterChoice name={`${id}-unit`} checked={value.unit === "shift"} onSelect={() => onChange({ unit: "shift" })}>
                  Theo ca
                </FilterChoice>
                <FilterChoice name={`${id}-unit`} checked={value.unit === "hour"} onSelect={() => onChange({ unit: "hour" })}>
                  Theo giờ
                </FilterChoice>
              </div>
            </FilterGroup>
          </div>
          <SheetFooter className="grid shrink-0 grid-cols-2 border-t bg-card px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
            <Button
              variant="outline"
              size="lg"
              disabled={!activeCount && value.unit === defaultDirectoryFilter.unit}
              onClick={() => onChange(defaultDirectoryFilter)}
            >
              Xóa bộ lọc
            </Button>
            <SheetClose render={<Button size="lg" />}>Xem kết quả</SheetClose>
          </SheetFooter>
          <div ref={popupContainer} />
        </SheetContent>
      </Sheet>
    </div>
  )
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 w-full text-lg font-semibold text-foreground">
        <span className="flex items-center gap-3 after:h-px after:flex-1 after:bg-control-border/60">
          {title}
        </span>
      </legend>
      {children}
    </fieldset>
  )
}

function FilterChoice({ name, checked, onSelect, children }: {
  name: string
  checked: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <label className="relative">
      <input className="peer absolute inset-0 size-full cursor-pointer opacity-0" type="radio" name={name} checked={checked} onChange={onSelect} />
      <span className="flex min-h-10 items-center gap-2.5 rounded-full border border-control-border bg-card px-3.5 font-medium text-foreground peer-hover:bg-muted peer-checked:border-brand-ink peer-checked:bg-brand-soft peer-checked:text-brand-ink peer-checked:[&>span]:bg-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-ink">
        {children}
        <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-current bg-transparent bg-clip-content p-[3px]" />
      </span>
    </label>
  )
}

function FilterSelect(props: ComponentProps<typeof NativeSelect>) {
  return (
    <div className="relative">
      <NativeSelect {...props} className={`${filterField} appearance-none pr-11`} />
      <span className="pointer-events-none absolute inset-y-2 right-0 grid w-10 place-items-center border-l text-muted-foreground">
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" aria-hidden="true" />
      </span>
    </div>
  )
}
