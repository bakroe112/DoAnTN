import type {
  Medication,
  MedicationLog,
  ScheduledDose,
} from "./types/medication.ts"
import { planAt } from "./medication-plan.ts"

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
  elderlyId?: string,
  { includeRecordedOutsidePlan = true } = {}
): ScheduledDose[] {
  const dateKey = medicationDateKey(now)
  const weekday = DAY_NAMES[new Date(`${dateKey}T00:00:00Z`).getUTCDay()]
  const logMap = new Map(
    logs
      .filter((log) => log.scheduled_time_verified && log.scheduled_time)
      .map((log) => [
        `${log.medication_id}:${+new Date(log.scheduled_time!)}`,
        log,
      ])
  )
  const doses = new Map<string, ScheduledDose>()
  for (const med of medications) {
    if (elderlyId && med.elderly_id !== elderlyId) continue
    for (const schedule of med.schedules) {
      if (
        !schedule.days.includes(weekday) ||
        dateKey < schedule.start_date ||
        (schedule.end_date && dateKey > schedule.end_date)
      )
        continue
      const time =
        schedule.time.length === 5 ? `${schedule.time}:00` : schedule.time
      const scheduled = new Date(`${dateKey}T${time}+07:00`)
      const plan = planAt(med.plans, scheduled)
      if (
        !plan ||
        plan.id !== schedule.plan_id ||
        plan.state !== "active" ||
        plan.use_mode !== "scheduled"
      )
        continue
      const key = `${med.id}:${+scheduled}`
      const log = logMap.get(key) ?? null
      if (doses.has(key)) continue
      doses.set(key, {
        medication_id: med.id,
        medication_name: log?.medication_name ?? plan.name,
        dosage: log?.dosage_snapshot ?? schedule.dosage,
        instructions: log?.instructions_snapshot ?? schedule.instructions,
        schedule_id: schedule.id,
        time: schedule.time.slice(0, 5),
        scheduled_time: scheduled.toISOString(),
        log,
        status: log?.status ?? "PENDING",
      })
    }
  }
  //  An early recorded dose retains its original identity even after a plan edit.
  for (const log of includeRecordedOutsidePlan ? logs : []) {
    if (
      !log.scheduled_time_verified ||
      !log.scheduled_time ||
      !log.schedule_id ||
      medicationDateKey(new Date(log.scheduled_time)) !== dateKey ||
      !medications.some(
        (m) =>
          m.id === log.medication_id &&
          (!elderlyId || m.elderly_id === elderlyId)
      )
    )
      continue
    const key = `${log.medication_id}:${+new Date(log.scheduled_time)}`
    doses.set(key, {
      medication_id: log.medication_id,
      medication_name: log.medication_name,
      dosage:
        log.dosage_snapshot ??
        doses.get(key)?.dosage ??
        "Chưa lưu liều tại thời điểm ghi nhận",
      instructions:
        log.instructions_snapshot ?? doses.get(key)?.instructions ?? "",
      scheduled_time: log.scheduled_time,
      schedule_id: log.schedule_id,
      time: formatMedicationDateTime(log.scheduled_time).time,
      log,
      status: log.status,
    })
  }
  return [...doses.values()].sort(
    (a, b) =>
      a.scheduled_time.localeCompare(b.scheduled_time) ||
      a.medication_name.localeCompare(b.medication_name)
  )
}

export function buildMedicationWeek(
  medications: Medication[],
  logs: MedicationLog[],
  now: Date
) {
  const { start } = medicationDayBounds(now)
  const todayStart = Date.parse(start)
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(todayStart + (index - 6) * DAY_MS)
    const doses = buildScheduledDoses(medications, logs, day, undefined, {
      includeRecordedOutsidePlan: false,
    })
    return {
      day,
      date: medicationDateKey(day),
      scheduled: doses.length,
      taken: doses.filter((dose) => dose.status === "TAKEN").length,
    }
  })
}
