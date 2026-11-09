import type { CreateMedicationPayload } from "./types/medication.ts"

export const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]
const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(+new Date(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value

export function validateMedicationPayload(
  value: CreateMedicationPayload
): string | null {
  if (!value.elderly_id) return "Vui lòng chọn người cao tuổi"
  if (!value.name.trim() || !value.indication.trim())
    return "Tên thuốc và mục đích sử dụng không được để trống"
  if (!value.phases.length || value.phases.length > 100)
    return "Cần có từ 1 đến 100 giai đoạn dùng thuốc"
  for (const [index, phase] of value.phases.entries()) {
    const prefix = `Giai đoạn ${index + 1}: `
    if (
      !validDate(phase.start_date) ||
      (phase.end_date !== null &&
        (!validDate(phase.end_date) || phase.end_date < phase.start_date))
    )
      return prefix + "ngày bắt đầu hoặc kết thúc không hợp lệ"
    if (
      index &&
      (!value.phases[index - 1].end_date ||
        phase.start_date <= value.phases[index - 1].end_date!)
    )
      return prefix + "phải bắt đầu sau khi giai đoạn trước kết thúc"
    if (value.use_mode === "as_needed") {
      if (!phase.dosage.trim() || !phase.condition.trim())
        return prefix + "cần có liều và điều kiện sử dụng"
      if (
        phase.max_doses_per_day !== null &&
        (!Number.isInteger(phase.max_doses_per_day) ||
          phase.max_doses_per_day < 1)
      )
        return prefix + "số lần tối đa phải là số nguyên dương"
      if (
        phase.min_interval_hours !== null &&
        (!Number.isFinite(phase.min_interval_hours) ||
          phase.min_interval_hours <= 0)
      )
        return prefix + "khoảng cách tối thiểu phải lớn hơn 0"
      continue
    }
    if (!phase.schedules.length) return prefix + "cần ít nhất một khung giờ"
    const seen = new Set<string>()
    for (const slot of phase.schedules) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time) || !slot.dosage.trim())
        return prefix + "giờ uống hoặc liều dùng không hợp lệ"
      if (!slot.days.length || slot.days.some((d) => !weekdays.includes(d)))
        return prefix + "cần chọn ngày uống hợp lệ"
      for (const day of slot.days) {
        const key = `${slot.time}:${day}`
        if (seen.has(key)) return prefix + "khung giờ bị trùng trong cùng ngày"
        seen.add(key)
      }
    }
  }
  return null
}
