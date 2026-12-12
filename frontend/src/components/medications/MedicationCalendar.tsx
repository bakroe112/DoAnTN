"use client"

import { useCallback, useMemo, useState } from "react"
import FullCalendar, { type DatesSetInfo } from "@fullcalendar/react"
import type {
  Medication,
  MedicationLog,
  ScheduledDose,
} from "@/lib/types/medication"
import { medicationDateKey } from "@/lib/medication-doses"
import { medicationStatusLabels } from "@/lib/medication-filters"
import {
  buildMedicationCalendarEvents,
  matchesMedicationCalendarSearch,
  type MedicationCalendarPosition,
  type MedicationCalendarView,
} from "@/lib/medication-calendar"
import { MedicationCalendarDetail } from "./MedicationCalendarDetail"
import { MedicationStatusBadge } from "./MedicationStatusBadge"
import {
  medicationCalendarOptions,
  medicationCalendarStatusColors,
} from "./medication-calendar-options"
import "@fullcalendar/react/skeleton.css"
import "@fullcalendar/react/themes/monarch/theme.css"
import "./medication-calendar.css"

interface Props {
  medications: Medication[]
  logs: MedicationLog[]
  doses: ScheduledDose[]
  now: Date
  search: string
  position: MedicationCalendarPosition | null
  onPositionChange: (position: MedicationCalendarPosition) => void
  onRecord: (dose: ScheduledDose) => void
}

export default function MedicationCalendar({
  medications,
  logs,
  doses,
  now,
  search,
  position,
  onPositionChange,
  onRecord,
}: Props) {
  const [initial] = useState(() => ({
    date: position?.date ?? medicationDateKey(now),
    view:
      position?.view ??
      (window.matchMedia("(max-width: 767px)").matches
        ? "timeGridDay"
        : "timeGridWeek"),
  }))
  const [range, setRange] = useState<{ start: Date; end: Date } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const events = useMemo(
    () =>
      range
        ? buildMedicationCalendarEvents(
            medications,
            logs,
            range.start,
            range.end
          )
        : [],
    [medications, logs, range]
  )
  const visible = useMemo(
    () =>
      events
        .filter((event) =>
          matchesMedicationCalendarSearch(
            event.extendedProps.dose.medication_name,
            search
          )
        )
        .map((event) => ({
          ...event,
          title: `${event.title} · ${medicationStatusLabels[event.extendedProps.dose.status]}`,
          color: `color-mix(in srgb, ${medicationCalendarStatusColors[event.extendedProps.dose.status]} 20%, var(--card))`,
          contrastColor: "var(--foreground)",
        })),
    [events, search]
  )
  const selected = events.find((event) => event.id === selectedId)
    ?.extendedProps.dose
  const onDatesSet = useCallback(
    (info: DatesSetInfo) => {
      setRange((previous) =>
        previous &&
        +previous.start === +info.start &&
        +previous.end === +info.end
          ? previous
          : { start: info.start, end: info.end }
      )
      onPositionChange({
        date: medicationDateKey(info.view.calendar.getDate()),
        view: info.view.type as MedicationCalendarView,
      })
    },
    [onPositionChange]
  )

  return (
    <section
      aria-label="Lịch uống thuốc"
      className="medication-calendar min-w-0 space-y-3"
    >
      <div
        className="flex flex-wrap items-center gap-2"
        aria-label="Chú thích trạng thái"
      >
        {(["PENDING", "TAKEN", "SKIPPED", "MISSED"] as const).map((status) => (
          <MedicationStatusBadge key={status} status={status} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Giờ Việt Nam · Bấm vào lần uống để xem chi tiết. Thuốc dùng khi cần được
        xem trong danh sách và lịch sử.
      </p>
      {range && !visible.length && (
        <p role="status" className="rounded-card border bg-muted/30 p-3 text-sm">
          {search.trim()
            ? "Không có lịch uống thuốc phù hợp với tìm kiếm trong khoảng này."
            : "Không có lịch uống thuốc trong khoảng đang xem."}
        </p>
      )}
      <div className="overflow-hidden card-background rounded-card border bg-card">
        <FullCalendar
          {...medicationCalendarOptions}
          initialDate={initial.date}
          initialView={initial.view}
          events={visible}
          datesSet={onDatesSet}
          now={now}
          eventClick={({ event }) => setSelectedId(event.id)}
        />
      </div>
      {selected && (
        <MedicationCalendarDetail
          dose={selected}
          doses={doses}
          now={now}
          onClose={() => setSelectedId(null)}
          onRecord={onRecord}
        />
      )}
    </section>
  )
}
