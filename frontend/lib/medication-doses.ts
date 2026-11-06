import type {
  Medication,
  MedicationLog,
  ScheduledDose,
} from "./types/medication"

export const MEDICATION_TIME_ZONE = "Asia/Ho_Chi_Minh"
const DAY_MS = 86_400_000
const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
]

export function medicationDateKey(date: Date): string {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10)
}

export function medicationDayBounds(now: Date) {
  const start = new Date(`${medicationDateKey(now)}T00:00:00+07:00`)
  return {
    start: start.toISOString(),
    end: new Date(+start + DAY_MS).toISOString(),
  }
}

export function formatMedicationDateTime(iso: string) {
  const date = new Date(iso)
  return {
    date: date.toLocaleDateString("vi-VN", {
      timeZone: MEDICATION_TIME_ZONE,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }),
    time: date.toLocaleTimeString("vi-VN", {
      timeZone: MEDICATION_TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
    }),
  }
}

export function isDoseToday(
  dose: Pick<ScheduledDose, "scheduled_time">,
  now: Date
) {
  return (
    medicationDateKey(new Date(dose.scheduled_time)) === medicationDateKey(now)
  )
}

export function isDoseOverdue(dose: ScheduledDose, now: Date) {
  return dose.status === "PENDING" && +new Date(dose.scheduled_time) < +now
}

//  Align updates to each minute so 00:00 changes the day without a page reload.
export function subscribeMedicationClock(
  onTick: (now: Date) => void,
  onRefresh: () => void
) {
  let day = medicationDateKey(new Date())
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    const now = new Date()
    onTick(now)
    if (medicationDateKey(now) !== day) {
      day = medicationDateKey(now)
      onRefresh()
    }
    timer = setTimeout(tick, 60_000 - (+now % 60_000))
  }
  const resume = () => {
    if (document.visibilityState !== "visible") return
    const now = new Date()
    day = medicationDateKey(now)
    onTick(now)
    onRefresh()
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  window.addEventListener("focus", resume)
  document.addEventListener("visibilitychange", resume)
  return () => {
    clearTimeout(timer)
    window.removeEventListener("focus", resume)
    document.removeEventListener("visibilitychange", resume)
  }
}

//  Một thuốc chỉ có một liều tại cùng thời điểm, kể cả khi lịch bị nhập trùng.
export function buildScheduledDoses(
  medications: Medication[],
  logs: MedicationLog[],
  now: Date,
  elderlyId?: string
): ScheduledDose[] {
  const dateKey = medicationDateKey(now)
  const weekday = DAY_NAMES[new Date(`${dateKey}T00:00:00Z`).getUTCDay()]
  const logMap = new Map(
    logs
      .filter((log) => log.scheduled_time_verified)
      .map((log) => [
        `${log.medication_id}:${+new Date(log.scheduled_time)}`,
        log,
      ])
  )
  const doses = new Map<string, ScheduledDose>()
  for (const med of medications) {
    if (elderlyId && med.elderly_id !== elderlyId) continue
    for (const schedule of med.schedules) {
      if (!schedule.days.includes(weekday)) continue
      const scheduled = new Date(`${dateKey}T${schedule.time}:00+07:00`)
      const key = `${med.id}:${+scheduled}`
      const log = logMap.get(key) ?? null
      if (doses.has(key)) continue
      doses.set(key, {
        medication_id: med.id,
        medication_name: med.name,
        dosage: med.dosage,
        instructions: med.instructions,
        schedule_id: schedule.id,
        time: schedule.time,
        scheduled_time: scheduled.toISOString(),
        log,
        status: log?.status ?? "PENDING",
      })
    }
  }
  return [...doses.values()].sort(
    (a, b) =>
      a.scheduled_time.localeCompare(b.scheduled_time) ||
      a.medication_name.localeCompare(b.medication_name)
  )
}
