"use client"

import { useId } from "react"
import { SHIFTS, WEEKDAYS } from "@/lib/community/constants"
import { Disclosure } from "@/src/components/shared/disclosure"
import { Checkbox } from "@/src/components/ui/checkbox"

export function CareSlotFilter({ value, onChange }: {
  value: string[]
  onChange: (slots: string[]) => void
}) {
  const id = useId()

  return (
    <Disclosure
      label={value.length ? `${value.length} ca đã chọn` : "Tất cả ca"}
      className="rounded-md border border-control-border bg-card px-3"
    >
      <div className="divide-y border-t">
        {WEEKDAYS.map((day, index) => (
          <fieldset key={day} className="min-w-0 py-2">
            <legend className="pt-2 font-medium">{day}</legend>
            <div className="grid grid-cols-2 gap-x-3">
              {Object.entries(SHIFTS).map(([shift, label]) => {
                const slot = `${index + 1}:${shift}`
                const checkboxId = `${id}-${slot}`
                return (
                  <label key={slot} htmlFor={checkboxId} className="flex min-h-10 cursor-pointer items-center gap-2 py-1 text-sm">
                    <Checkbox
                      id={checkboxId}
                      checked={value.includes(slot)}
                      onCheckedChange={(checked) => onChange(checked ? [...value, slot] : value.filter((item) => item !== slot))}
                    />
                    <span>{label}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </Disclosure>
  )
}
