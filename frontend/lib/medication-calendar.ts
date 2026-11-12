import type { EventInput } from "@fullcalendar/react"
import type {
  Medication,
  MedicationLog,
  ScheduledDose,
} from "./types/medication.ts"
import { buildScheduledDoses, medicationDateKey } from "./medication-doses.ts"

export type MedicationCalendarView =
  "dayGridMonth" | "timeGridWeek" | "timeGridDay"
export interface MedicationCalendarPosition {
  date: string
  view: MedicationCalendarView
}

export interface MedicationCalendarEvent extends EventInput {
  id: string
  title: string
  start: string
  extendedProps: { dose: ScheduledDose }
}

export function matchesMedicationCalendarSearch(name: string, search: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLocaleLowerCase("vi-VN")
      .trim()
  return normalize(name).includes(normalize(search))
}

//  FullCalendar supplies a visible range with an exclusive end.
export function buildMedicationCalendarEvents(
  medications: Medication[],
  logs: MedicationLog[],
  start: Date,
  end: Date
): MedicationCalendarEvent[] {
  if (!Number.isFinite(+start) || !Number.isFinite(+end) || +start >= +end)
    return []
  const events: MedicationCalendarEvent[] = []
  const firstDay = new Date(`${medicationDateKey(start)}T00:00:00+07:00`)
  for (let day = +firstDay; day < +end; day += 86_400_000) {
    for (const dose of buildScheduledDoses(medications, logs, new Date(day))) {
      const instant = +new Date(dose.scheduled_time)
      if (instant < +start || instant >= +end) continue
      events.push({
        id: `${dose.medication_id}:${instant}`,
        title: `${dose.medication_name} · ${dose.dosage}`,
        start: dose.scheduled_time,
        allDay: false,
        extendedProps: { dose },
      })
    }
  }
  return events
}
