"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FullCalendar, {
  type CalendarRef,
  type DatesSetInfo,
  type EventDisplayInfo,
  type EventInput,
} from "@fullcalendar/react"
import { Calendar03Icon, RefreshIcon } from "@hugeicons/core-free-icons"
import {
  appointmentTitle,
  type Appointment,
  type AppointmentElder,
} from "@/lib/appointments"
import { todoToday } from "@/lib/todos"
import type { TodoCalendarPosition, TodoCalendarView } from "@/lib/types/todo"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { IconButton } from "@/src/components/ui/icon-button"
import { workCalendarOptions } from "@/src/components/todos/todo-calendar-options"
import { AppointmentRow, type AppointmentRowActions } from "./AppointmentList"
import "@fullcalendar/react/skeleton.css"
import "@fullcalendar/react/themes/monarch/theme.css"
import "../medications/medication-calendar.css"

function renderAppointment({ event }: EventDisplayInfo) {
  const { elderName, kind, time } = event.extendedProps
  return (
    <div className="min-w-0 px-1 py-0.5 text-xs leading-snug wrap-anywhere whitespace-normal">
      <span className="block font-semibold">{elderName}</span>
      <span className="block">
        {time} · {kind}
      </span>
    </div>
  )
}

export default function AppointmentCalendar({
  appointments,
  elders,
  today,
  focusDate,
  position,
  actions,
  onPositionChange,
  onCreate,
  onRefresh,
}: {
  appointments: Appointment[]
  elders: Map<string, AppointmentElder>
  today: string
  focusDate?: string
  position: TodoCalendarPosition | null
  actions: AppointmentRowActions
  onPositionChange: (value: TodoCalendarPosition) => void
  onCreate: (date: string, time: string | null) => void
  onRefresh: () => void
}) {
  const calendar = useRef<CalendarRef>(null)
  const [initial] = useState(() => ({
    date: focusDate ?? position?.date ?? today,
    view:
      position?.view ??
      (window.matchMedia("(max-width: 767px)").matches
        ? "timeGridDay"
        : "dayGridMonth"),
  }))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = appointments.find(
    (appointment) => appointment.id === selectedId
  )
  const elder = selected && elders.get(selected.elderly_id)
  const events = useMemo(
    () =>
      appointments.flatMap((appointment): EventInput[] => {
        const elder = elders.get(appointment.elderly_id)
        if (!elder) return []
        const kind = appointmentTitle(appointment)
        const day = appointment.scheduled_date
        const time = appointment.appointment_time?.slice(0, 5)
        const color =
          appointment.kind === "medical_visit"
            ? "var(--brand-soft)"
            : "var(--info-soft)"
        return [
          {
            id: appointment.id,
            title: `${elder.full_name} · ${kind}`,
            start: time ? `${day}T${time}:00+07:00` : day,
            allDay: !time,
            color,
            contrastColor: "var(--foreground)",
            extendedProps: {
              elderName: elder.full_name,
              kind,
              time: time ?? "Cả ngày",
            },
          },
        ]
      }),
    [appointments, elders]
  )

  useEffect(() => {
    const api = calendar.current?.getApi()
    if (focusDate && api && todoToday(+api.getDate()) !== focusDate)
      api.gotoDate(focusDate)
  }, [focusDate])

  const datesSet = useCallback(
    (info: DatesSetInfo) => {
      onPositionChange({
        date: todoToday(+info.view.calendar.getDate()),
        view: info.view.type as TodoCalendarView,
      })
    },
    [onPositionChange]
  )

  return (
    <ProfilePanel
      title="Lịch hẹn"
      aria-label="Lịch hẹn"
      icon={Calendar03Icon}
      heading="h2"
      className="medication-calendar"
      bodyClassName="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Giờ Việt Nam (UTC+7). Bấm ô lịch để thêm hẹn, bấm lịch hẹn để xem chi
          tiết.
        </p>
        <IconButton
          type="button"
          variant="ghost"
          disabled={actions.disabled}
          onClick={onRefresh}
          icon={RefreshIcon}
          label="Làm mới lịch hẹn"
        />
      </div>
      <div className="overflow-hidden rounded-card border bg-card card-background">
        <FullCalendar
          ref={calendar}
          {...workCalendarOptions}
          initialDate={initial.date}
          initialView={initial.view}
          datesSet={datesSet}
          events={events}
          eventContent={renderAppointment}
          dateClick={({ dateStr, allDay }) => {
            if (!actions.disabled)
              onCreate(
                dateStr.slice(0, 10),
                allDay ? null : dateStr.slice(11, 16)
              )
          }}
          eventClick={({ event }) => setSelectedId(event.id)}
        />
      </div>
      {selected && elder && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        >
          <DialogContent className="w-[calc(100%-2rem)]">
            <DialogHeader>
              <DialogTitle>Chi tiết lịch hẹn</DialogTitle>
            </DialogHeader>
            <AppointmentRow
              appointment={selected}
              elder={elder}
              {...actions}
              onEdit={(item) => {
                setSelectedId(null)
                actions.onEdit(item)
              }}
              onCancel={(item) => {
                setSelectedId(null)
                actions.onCancel(item)
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </ProfilePanel>
  )
}
