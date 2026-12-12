"use client"

import { Calendar03Icon, RefreshIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FullCalendar, {
  type CalendarRef,
  type DatesSetInfo,
} from "@fullcalendar/react"
import { buildTodoCalendarEvents } from "@/lib/todo-calendar"
import { todoToday } from "@/lib/todos"
import type {
  Todo,
  TodoCalendarPosition,
  TodoCalendarRange,
  TodoCalendarView,
  TodoFilter,
} from "@/lib/types/todo"
import { Badge } from "@/src/components/ui/badge"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import { TodoCalendarDetail } from "./TodoCalendarDetail"
import {
  todoCalendarColors,
  todoCalendarOptions,
} from "./todo-calendar-options"
import "@fullcalendar/react/skeleton.css"
import "@fullcalendar/react/themes/monarch/theme.css"
import "../medications/medication-calendar.css"

interface Props {
  todos: Todo[]
  date: string
  filter: TodoFilter
  now: number
  disabled: boolean
  loading: boolean
  position: TodoCalendarPosition | null
  onPositionChange: (position: TodoCalendarPosition) => void
  onRangeChange: (range: TodoCalendarRange) => void
  onCreate: (date: string, time: string | null) => void
  onToggle: (todo: Todo, onError: (cause: unknown) => void) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onRefresh: () => void
}

export default function TodoCalendar({
  todos,
  date,
  filter,
  now,
  disabled,
  loading,
  position,
  onPositionChange,
  onRangeChange,
  onCreate,
  onToggle,
  onEdit,
  onDelete,
  onRefresh,
}: Props) {
  const ref = useRef<CalendarRef>(null)
  const [initial] = useState(() => ({
    date,
    view:
      position?.view ??
      (window.matchMedia("(max-width: 767px)").matches
        ? "timeGridDay"
        : "dayGridMonth"),
  }))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const events = useMemo(
    () =>
      buildTodoCalendarEvents(todos, filter, now).map((event) => ({
        ...event,
        color: `color-mix(in srgb, ${todoCalendarColors[event.extendedProps.status]} 20%, var(--card))`,
        contrastColor: "var(--foreground)",
      })),
    [todos, filter, now]
  )
  const selected = todos.find((todo) => todo.id === selectedId)

  useEffect(() => {
    const api = ref.current?.getApi()
    if (api && todoToday(+api.getDate()) !== date) api.gotoDate(date)
  }, [date])

  const datesSet = useCallback(
    (info: DatesSetInfo) => {
      onRangeChange({
        start: info.startStr.slice(0, 10),
        end: info.endStr.slice(0, 10),
      })
      onPositionChange({
        date: todoToday(+info.view.calendar.getDate()),
        view: info.view.type as TodoCalendarView,
      })
      setSelectedId(null)
    },
    [onPositionChange, onRangeChange]
  )

  return (
    <div aria-busy={loading}>
      <ProfilePanel
        title="Lịch công việc"
        aria-label="Lịch công việc"
        icon={Calendar03Icon}
        heading="h2"
        className="medication-calendar"
        bodyClassName="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            aria-label="Chú thích lịch công việc"
          >
            <Badge
              variant="outline"
              className="border-transparent bg-primary/15 text-primary"
            >
              Chưa xong
            </Badge>
            <Badge variant="success">Đã xong</Badge>
            <Badge variant="destructive">Quá hạn</Badge>
            <Badge variant="destructive">Trễ hạn</Badge>
          </div>
          <IconButton
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={onRefresh}
            busyLabel={loading ? "Đang tải lịch công việc..." : undefined}
            icon={RefreshIcon}
            label="Làm mới lịch công việc"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Giờ Việt Nam (UTC+7). Bấm ô lịch để thêm việc, bấm công việc để xem
          chi tiết. Bộ lọc áp dụng trong khoảng lịch đang xem.
        </p>
        {!loading && !events.length && (
          <p
            role="status"
            className="rounded-card border bg-muted/30 p-3 text-sm"
          >
            Không có công việc phù hợp trong khoảng lịch đang xem.
          </p>
        )}
        <div className="overflow-hidden card-background rounded-card border bg-card">
          <FullCalendar
            ref={ref}
            {...todoCalendarOptions}
            initialDate={initial.date}
            initialView={initial.view}
            events={events}
            datesSet={datesSet}
            now={new Date(now)}
            dateClick={(info) => {
              if (!disabled)
                onCreate(
                  info.dateStr.slice(0, 10),
                  info.allDay ? null : info.dateStr.slice(11, 16)
                )
            }}
            eventClick={({ event }) => {
              if (!disabled) setSelectedId(event.id)
            }}
          />
        </div>
      </ProfilePanel>
      {selected && (
        <TodoCalendarDetail
          key={selected.id}
          todo={selected}
          now={now}
          busy={disabled}
          onClose={() => setSelectedId(null)}
          onToggle={(onError) => onToggle(selected, onError)}
          onEdit={() => {
            setSelectedId(null)
            onEdit(selected)
          }}
          onDelete={() => {
            setSelectedId(null)
            onDelete(selected)
          }}
        />
      )}
    </div>
  )
}
