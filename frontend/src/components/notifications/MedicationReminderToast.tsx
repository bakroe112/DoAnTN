"use client"

import Link from "next/link"
import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, Notification01Icon } from "@hugeicons/core-free-icons"
import type { ReminderGroup } from "@/lib/notifications/reminders"
import { Button } from "@/src/components/ui/button"

export function MedicationReminderToast({ group }: { group: ReminderGroup }) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  return (
    <div
      aria-atomic="true"
      className="pointer-events-auto flex items-start gap-3 rounded-3xl border border-primary/20 bg-popover p-4 text-sm text-popover-foreground shadow-md motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in-0 motion-safe:slide-in-from-right-4"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <HugeiconsIcon
          icon={Notification01Icon}
          className="size-5"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">Đến giờ uống thuốc</p>
        <p className="font-medium break-words">
          {group.elderlyName} - {group.time}
        </p>
        <p className="break-words text-muted-foreground">
          {group.doses
            .map((dose) => `${dose.medication_name} (${dose.dosage})`)
            .join(", ")}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-1 self-stretch">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="-mt-1 -mr-1 text-muted-foreground"
          aria-label={`Đóng nhắc uống thuốc cho ${group.elderlyName} lúc ${group.time}`}
          onClick={() => setDismissed(true)}
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Button>
        <Link
          href={group.url}
          className="inline-flex min-h-9 items-center rounded-full px-2 font-medium whitespace-nowrap text-primary underline-offset-4 transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Xem lịch uống
        </Link>
      </div>
    </div>
  )
}
