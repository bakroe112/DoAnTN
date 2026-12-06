"use client"

import { useId, useState, type RefObject } from "react"
import { Autocomplete } from "@base-ui/react/autocomplete"
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { Input } from "@/src/components/ui/input"

//  Danh mục cấp tỉnh theo Quyết định 19/2025/QĐ-TTg.
const regions = [
  "Hà Nội",
  "Cao Bằng",
  "Tuyên Quang",
  "Điện Biên",
  "Lai Châu",
  "Sơn La",
  "Lào Cai",
  "Thái Nguyên",
  "Lạng Sơn",
  "Quảng Ninh",
  "Bắc Ninh",
  "Phú Thọ",
  "Hải Phòng",
  "Hưng Yên",
  "Ninh Bình",
  "Thanh Hóa",
  "Nghệ An",
  "Hà Tĩnh",
  "Quảng Trị",
  "Huế",
  "Đà Nẵng",
  "Quảng Ngãi",
  "Gia Lai",
  "Khánh Hòa",
  "Đắk Lắk",
  "Lâm Đồng",
  "Đồng Nai",
  "Hồ Chí Minh",
  "Tây Ninh",
  "Đồng Tháp",
  "Vĩnh Long",
  "An Giang",
  "Cần Thơ",
  "Cà Mau",
].sort(new Intl.Collator("vi").compare)

const controlClass = "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:-outline-offset-2"

export function RegionFilter({
  value,
  onChange,
  hideLabel = false,
  inputClassName,
  popupContainer,
}: {
  value: string
  onChange: (value: string) => void
  hideLabel?: boolean
  inputClassName?: string
  popupContainer?: RefObject<HTMLDivElement | null>
}) {
  const id = useId()
  const [showAll, setShowAll] = useState(false)

  return (
    <div className={cn("min-w-0 text-sm", !hideLabel && "space-y-1.5")}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "block font-medium"}>Khu vực</label>
      <Autocomplete.Root
        items={regions}
        value={value}
        locale="en"
        filter={showAll ? null : undefined}
        openOnInputClick
        onOpenChange={(open, details) => setShowAll(open && details.reason === "trigger-press")}
        onValueChange={(next) => {
          setShowAll(false)
          onChange(next)
        }}
      >
        <Autocomplete.InputGroup className="relative">
          <Autocomplete.Input
            id={id}
            placeholder="Tỉnh / thành phố"
            render={<Input className={cn("pr-10", value && "pr-[4.5rem]", inputClassName)} />}
          />
          <div className="absolute inset-y-0 right-1 flex items-center">
            <Autocomplete.Clear aria-label="Xóa bộ lọc khu vực" tabIndex={0} className={controlClass}>
              <HugeiconsIcon icon={Cancel01Icon} className="size-4" aria-hidden="true" />
            </Autocomplete.Clear>
            <Autocomplete.Trigger aria-label="Chọn tỉnh hoặc thành phố" className={controlClass}>
              <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" aria-hidden="true" />
            </Autocomplete.Trigger>
          </div>
        </Autocomplete.InputGroup>
        <Autocomplete.Portal container={popupContainer}>
          <Autocomplete.Positioner align="start" sideOffset={4} className="z-50">
            <Autocomplete.Popup className="w-(--anchor-width) max-w-(--available-width) rounded-lg border border-control-border bg-popover text-popover-foreground shadow-md">
              <Autocomplete.Empty className="px-3 py-2 text-sm text-muted-foreground">
                Bạn có thể lọc theo tên khu vực đã nhập.
              </Autocomplete.Empty>
              <Autocomplete.List className="max-h-[min(16rem,var(--available-height))] overflow-y-auto overscroll-contain p-1 data-empty:p-0">
                {(region: string) => (
                  <Autocomplete.Item
                    key={region}
                    value={region}
                    className="flex min-h-10 cursor-pointer items-center rounded-md px-2 py-1 text-sm wrap-anywhere outline-none data-highlighted:bg-brand-soft data-highlighted:text-brand-ink"
                  >
                    {region}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </div>
  )
}
