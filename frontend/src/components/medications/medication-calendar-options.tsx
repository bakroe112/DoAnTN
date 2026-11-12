import type { CalendarOptions, EventDisplayInfo } from "@fullcalendar/react"
import dayGridPlugin from "@fullcalendar/react/daygrid"
import timeGridPlugin from "@fullcalendar/react/timegrid"
import themePlugin from "@fullcalendar/react/themes/monarch"
import viLocale from "@fullcalendar/react/locales/vi"
import type { ScheduledDose } from "@/lib/types/medication"
import { MEDICATION_TIME_ZONE } from "@/lib/medication-doses"

export const medicationCalendarStatusColors = {
  PENDING: "var(--secondary)",
  TAKEN: "var(--risk-low)",
  SKIPPED: "var(--risk-medium)",
  MISSED: "var(--destructive)",
}
const timeFormat = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
} as const

function renderDose({ event }: EventDisplayInfo) {
  const dose = event.extendedProps.dose as ScheduledDose
  return (
    <div className="min-w-0 px-1 py-0.5 text-xs leading-snug whitespace-normal">
      <span className="block font-semibold">
        {dose.time} · {dose.medication_name}
      </span>
      <span className="block">{dose.dosage}</span>
    </div>
  )
}

export const medicationCalendarOptions: CalendarOptions = {
  plugins: [themePlugin, dayGridPlugin, timeGridPlugin],
  locale: viLocale,
  firstDay: 1,
  timeZone: MEDICATION_TIME_ZONE,
  headerToolbar: {
    start: "prev,next today",
    center: "title",
    end: "timeGridDay,timeGridWeek,dayGridMonth",
  },
  toolbarClass: "medication-calendar-toolbar",
  buttonClass: "medication-calendar-button",
  height: 650,
  allDaySlot: false,
  nowIndicator: true,
  editable: false,
  selectable: false,
  eventInteractive: true,
  eventTimeFormat: timeFormat,
  slotHeaderFormat: timeFormat,
  displayEventEnd: false,
  //  A visual slot for an instantaneous dose, never a stored treatment duration.
  defaultTimedEventDuration: "00:15:00",
  eventMinHeight: 42,
  slotEventOverlap: false,
  dayMaxEvents: 3,
  eventMaxStack: 3,
  moreLinkClick: "popover",
  scrollTime: "06:00:00",
  eventContent: renderDose,
}
