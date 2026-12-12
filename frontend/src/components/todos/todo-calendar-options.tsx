import type { CalendarOptions, EventDisplayInfo } from "@fullcalendar/react"
import dayGridPlugin from "@fullcalendar/react/daygrid"
import timeGridPlugin from "@fullcalendar/react/timegrid"
import interactionPlugin from "@fullcalendar/react/interaction"
import themePlugin from "@fullcalendar/react/themes/monarch"
import viLocale from "@fullcalendar/react/locales/vi"
import {
  TODO_TIME_ZONE,
  todoCalendarLabels,
  type TodoCalendarEvent,
} from "@/lib/todo-calendar"
import { todoPriorities } from "@/lib/types/todo"

export const todoCalendarColors = {
  pending: "var(--primary)",
  completed: "var(--risk-low)",
  overdue: "var(--destructive)",
  late: "var(--destructive)",
}

function renderTodo({ event }: EventDisplayInfo) {
  const { todo, status } =
    event.extendedProps as TodoCalendarEvent["extendedProps"]
  return (
    <div className="min-w-0 px-1 py-0.5 text-xs leading-snug whitespace-normal">
      <span className="block font-semibold break-words">{todo.title}</span>
      <span className="block">
        {todo.due_time?.slice(0, 5) ?? "Cả ngày"} · {todoCalendarLabels[status]}{" "}
        · {todoPriorities[todo.priority]}
      </span>
    </div>
  )
}

const timeFormat = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
} as const

export const workCalendarOptions: CalendarOptions = {
  plugins: [themePlugin, dayGridPlugin, timeGridPlugin, interactionPlugin],
  locale: viLocale,
  firstDay: 1,
  timeZone: TODO_TIME_ZONE,
  headerToolbar: {
    start: "prev,next today",
    center: "title",
    end: "timeGridDay,timeGridWeek,dayGridMonth",
  },
  toolbarClass: "medication-calendar-toolbar",
  buttonClass: "medication-calendar-button",
  height: 650,
  allDaySlot: true,
  allDayText: "Cả ngày",
  nowIndicator: true,
  editable: false,
  selectable: false,
  eventInteractive: true,
  eventTimeFormat: timeFormat,
  slotHeaderFormat: timeFormat,
  displayEventEnd: false,
  defaultTimedEventDuration: "00:15:00",
  eventMinHeight: 42,
  slotEventOverlap: false,
  dayMaxEvents: 3,
  eventMaxStack: 3,
  moreLinkClick: "popover",
  scrollTime: "06:00:00",
}

export const todoCalendarOptions: CalendarOptions = {
  ...workCalendarOptions,
  eventContent: renderTodo,
}
