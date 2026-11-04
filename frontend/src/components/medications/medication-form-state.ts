import { useState } from "react"
import type {
  CreateMedicationPayload,
  Medication,
} from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"

export const allDays = [
  { id: "monday", label: "Thứ 2" },
  { id: "tuesday", label: "Thứ 3" },
  { id: "wednesday", label: "Thứ 4" },
  { id: "thursday", label: "Thứ 5" },
  { id: "friday", label: "Thứ 6" },
  { id: "saturday", label: "Thứ 7" },
  { id: "sunday", label: "Chủ nhật" },
]
export type FormSchedule = { tempId: string; time: string; days: string[] }
const newSchedule = (): FormSchedule => ({
  tempId: crypto.randomUUID(),
  time: "08:00",
  days: allDays.map((day) => day.id),
})

export function useMedicationForm(
  medication: Medication | null | undefined,
  profiles: ElderlyProfile[],
  selectedElderlyId?: string
) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formData, setFormData] = useState(() => ({
    name: medication?.name ?? "",
    dosage: medication?.dosage ?? "",
    instructions: medication?.instructions ?? "",
    status: medication?.status ?? "PENDING",
    elderly_id:
      medication?.elderly_id ??
      selectedElderlyId ??
      (profiles.length === 1 ? profiles[0].id : ""),
    schedules: medication
      ? medication.schedules.map((s) => ({ ...s, tempId: s.id }))
      : [newSchedule()],
  }))

  function validate() {
    const next: Record<string, string> = {}
    if (!profiles.some((p) => p.id === formData.elderly_id))
      next.elderly_id = "Vui lòng chọn người cao tuổi"
    if (!formData.name.trim()) next.name = "Tên thuốc không được để trống"
    if (!formData.dosage.trim()) next.dosage = "Liều lượng không được để trống"
    if (!formData.instructions.trim())
      next.instructions = "Hướng dẫn không được để trống"
    if (!formData.schedules.length)
      next.schedules = "Phải có ít nhất một lịch uống thuốc"
    formData.schedules.forEach((s, i) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))
        next[`schedule-${i}-time`] = "Giờ uống không hợp lệ"
      if (!s.days.length)
        next[`schedule-${i}-days`] = "Phải chọn ít nhất một ngày"
    })
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function submit(
    onSubmit: (payload: CreateMedicationPayload) => Promise<void>
  ) {
    if (!validate()) return false
    setLoading(true)
    try {
      await onSubmit({
        ...formData,
        name: formData.name.trim(),
        dosage: formData.dosage.trim(),
        instructions: formData.instructions.trim(),
        schedules: formData.schedules.map(({ time, days }) => ({ time, days })),
      })
      return true
    } catch (error) {
      setErrors({
        submit:
          error instanceof Error
            ? error.message
            : "Không thể lưu thuốc. Vui lòng thử lại.",
      })
      return false
    } finally {
      setLoading(false)
    }
  }

  function updateSchedule(index: number, schedule: FormSchedule) {
    setFormData((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s, i) => (i === index ? schedule : s)),
    }))
  }
  return {
    formData,
    setFormData,
    errors,
    loading,
    submit,
    updateSchedule,
    addSchedule: () =>
      setFormData((prev) => ({
        ...prev,
        schedules: [...prev.schedules, newSchedule()],
      })),
    removeSchedule: (index: number) =>
      setFormData((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((_, i) => i !== index),
      })),
  }
}
