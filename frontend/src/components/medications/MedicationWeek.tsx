import { Calendar03Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  buildMedicationWeek,
  MEDICATION_TIME_ZONE,
  medicationDateKey,
} from "@/lib/medication-doses"
import type { Medication, MedicationLog } from "@/lib/types/medication"
import { cn } from "@/lib/utils"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import styles from "./medication-card.module.css"

const title = "Theo dõi uống thuốc 7 ngày"

const weekdayFormat = new Intl.DateTimeFormat("vi-VN", {
  weekday: "short",
  timeZone: MEDICATION_TIME_ZONE,
})
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  timeZone: MEDICATION_TIME_ZONE,
})

export function MedicationWeek({
  medications,
  logs,
  now,
}: {
  medications: Medication[]
  logs: MedicationLog[]
  now: Date
}) {
  const today = medicationDateKey(now)
  const week = buildMedicationWeek(medications, logs, now)

  return (
    <ProfilePanel
      title={title}
      aria-label={title}
      icon={Calendar03Icon}
      className={cn(styles.panel, "w-full")}
      bodyClassName="@container"
    >
      <ul
        role="list"
        className="grid grid-cols-4 gap-1.5 @min-[15rem]:grid-cols-7 @min-[30rem]:gap-2"
      >
        {week.map(({ day, date, scheduled, taken }) => {
          const complete = scheduled > 0 && taken === scheduled
          const isToday = date === today
          const dayLabel = dateFormat.format(day)
          return (
            <li
              key={date}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "flex min-h-24 min-w-0 flex-col items-center justify-between gap-2 rounded-md rounded-ee-xl border border-border px-0.5 py-2.5 text-center",
                isToday ? "bg-brand-soft text-brand-ink" : "bg-background"
              )}
            >
              <time
                dateTime={date}
                className="flex flex-col gap-0.5 text-[0.6875rem] leading-4 tabular-nums @min-[22rem]:text-xs"
                aria-label={isToday ? `Hôm nay, ${dayLabel}` : undefined}
              >
                <span className="font-semibold">
                  {weekdayFormat.format(day)}
                </span>
                <span className={cn(!isToday && "text-muted-foreground")}>
                  {dayLabel}
                </span>
              </time>
              <div
                className={cn(
                  "flex min-h-6 w-fit max-w-full min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold wrap-anywhere tabular-nums @min-[22rem]:min-w-10",
                  complete
                    ? "bg-success-soft text-success-ink"
                    : scheduled
                      ? "bg-surface-secondary text-foreground"
                      : "text-muted-foreground"
                )}
              >
                <span className="sr-only">
                  {complete
                    ? `Đã uống đủ ${scheduled} liều`
                    : scheduled
                      ? `Đã uống ${taken} trên ${scheduled} liều`
                      : "Không có lịch uống"}
                </span>
                {complete ? (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    aria-hidden="true"
                    className="size-4"
                  />
                ) : (
                  <span aria-hidden="true">
                    {scheduled ? `${taken}/${scheduled}` : "-"}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </ProfilePanel>
  )
}
