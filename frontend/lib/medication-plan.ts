import type {
  Medication,
  MedicationPhase,
  MedicationPlan,
  TreatmentStatus,
} from "./types/medication.ts"

export const treatmentLabels: Record<TreatmentStatus, string> = {
  active: "Đang dùng",
  paused: "Tạm ngừng",
  stopped: "Đã ngừng",
  upcoming: "Chưa bắt đầu",
  completed: "Đã kết thúc",
  between_phases: "Đang nghỉ giữa đợt",
}

export function localDateKey(now: Date) {
  return new Date(+now + 7 * 3_600_000).toISOString().slice(0, 10)
}

export function planAt(plans: MedicationPlan[], instant: Date) {
  return plans.find(
    (p) =>
      +new Date(p.valid_from) <= +instant &&
      (!p.valid_until || +instant < +new Date(p.valid_until))
  )
}

export function phaseAt(plan: MedicationPlan | undefined, date: string) {
  return plan?.phases.find(
    (p) => p.start_date <= date && (!p.end_date || date <= p.end_date)
  )
}

export function treatmentStatus(
  med: Pick<Medication, "treatment_state" | "plans">,
  now: Date
): TreatmentStatus {
  if (med.treatment_state !== "active") return med.treatment_state
  const plan = planAt(med.plans, now)
  if (!plan?.phases.length) return "upcoming"
  const date = localDateKey(now)
  if (phaseAt(plan, date)) return "active"
  if (plan.phases[0].start_date > date) return "upcoming"
  if (plan.phases.every((p) => p.end_date && p.end_date < date))
    return "completed"
  return "between_phases"
}

//  The displayed end is inclusive; calendar months clamp to their last valid day.
export function durationEnd(
  start: string,
  count: number,
  unit: "days" | "months"
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !Number.isInteger(count) ||
    count < 1
  )
    return ""
  const date = new Date(`${start}T00:00:00Z`)
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== start)
    return ""
  if (unit === "days") date.setUTCDate(date.getUTCDate() + count)
  else {
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + count)
    const last = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)
    ).getUTCDate()
    date.setUTCDate(Math.min(day, last))
  }
  date.setUTCDate(date.getUTCDate() - 1)
  if (!Number.isFinite(+date)) return ""
  const result = date.toISOString().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(result) ? result : ""
}

export function phasePeriod(phase: MedicationPhase) {
  const format = (s: string) => s.split("-").reverse().join("/")
  return `${format(phase.start_date)} - ${phase.end_date === null ? "Dài hạn" : phase.end_date ? format(phase.end_date) : "Chưa nhập ngày kết thúc"}`
}
