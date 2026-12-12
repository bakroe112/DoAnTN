"use client"

import { useId, useRef, useState } from "react"
import { Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  appointmentSearchText,
  type AppointmentElder,
} from "@/lib/appointments"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { EmptyState } from "@/src/components/ui/resource-state"

function ElderIdentity({ elder }: { elder: AppointmentElder }) {
  return (
    <>
      <span aria-hidden="true" className="shrink-0">
        <ProfileAvatar
          name={elder.full_name}
          src={elder.avatar_url ?? undefined}
          className="size-10"
        />
      </span>
      <span className="min-w-0 flex-1 space-y-0.5 text-left wrap-anywhere">
        <span className="block text-sm font-semibold">{elder.full_name}</span>
        {elder.care_groups && (
          <span className="block text-xs text-muted-foreground">
            {elder.care_groups.name}
          </span>
        )}
      </span>
    </>
  )
}

export function AppointmentElderPicker({
  elders,
  value,
  onChange,
  locked,
}: {
  elders: AppointmentElder[]
  value: string
  onChange: (id: string) => void
  locked: boolean
}) {
  const regionId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selected = elders.find((elder) => elder.id === value)
  const search = appointmentSearchText(query)
  const matches = elders.filter((elder) =>
    appointmentSearchText(elder.full_name).includes(search)
  )

  function select(id: string) {
    onChange(id)
    setOpen(false)
    setQuery("")
    trigger.current?.focus()
  }

  return (
    <div className="space-y-2">
      {selected && (
        <div className="flex min-w-0 items-center gap-3 rounded-lg border p-3">
          <ElderIdentity elder={selected} />
          <HugeiconsIcon
            icon={Tick02Icon}
            className="size-5 shrink-0 text-brand-ink"
            aria-hidden="true"
          />
        </div>
      )}
      {locked ? (
        !selected && (
          <EmptyState description="Hồ sơ người cao tuổi không còn khả dụng." />
        )
      ) : (
        <Button
          ref={trigger}
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls={regionId}
          onClick={() => setOpen((value) => !value)}
        >
          {selected ? "Đổi người cao tuổi" : "Chọn người cao tuổi"}
        </Button>
      )}
      <div id={regionId} hidden={!open} className="space-y-3">
        {open && (
          <>
            <Input
              autoFocus
              type="search"
              value={query}
              aria-label="Tìm người cao tuổi theo tên"
              placeholder="Tìm theo tên"
              onChange={(event) => setQuery(event.target.value)}
            />
            {matches.length ? (
              <ul
                aria-label="Người cao tuổi có thể chọn"
                className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto p-1 sm:grid-cols-2"
              >
                {matches.map((elder) => (
                  <li key={elder.id} className="min-w-0">
                    <Button
                      type="button"
                      variant="outline"
                      aria-pressed={value === elder.id}
                      className="h-auto min-h-14 w-full min-w-0 justify-start gap-2 p-2 whitespace-normal aria-pressed:bg-brand-soft aria-pressed:text-brand-ink"
                      onClick={() => select(elder.id)}
                    >
                      <ElderIdentity elder={elder} />
                      {value === elder.id && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState description="Không tìm thấy người cao tuổi theo tên này." />
            )}
          </>
        )}
      </div>
    </div>
  )
}
