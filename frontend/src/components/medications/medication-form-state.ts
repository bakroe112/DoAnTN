import { useState } from "react"
import type {
  CreateMedicationPayload,
  Medication,
  MedicationPhase,
} from "@/lib/types/medication"
import { localDateKey } from "@/lib/medication-plan"
import {
  validateMedicationPayload,
  weekdays,
} from "@/lib/medication-validation"
import { errorMessage } from "@/lib/utils/error-message"

export const newSchedule = () => ({
  id: crypto.randomUUID(),
  time: "08:00",
  days: [...weekdays],
  dosage: "",
  instructions: "",
})
export const newPhase = (
  start = localDateKey(new Date())
): MedicationPhase => ({
  id: crypto.randomUUID(),
  start_date: start,
  end_date: null,
  schedules: [newSchedule()],
  dosage: "",
  instructions: "",
  condition: "",
  max_doses_per_day: null,
  min_interval_hours: null,
})

export function useMedicationForm(
  medication: Medication | null | undefined,
  elderlyId: string,
  addPackage: boolean
) {
  const plan = medication?.plans.find((p) => !p.valid_until)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<CreateMedicationPayload>(() => ({
    elderly_id: medication?.elderly_id ?? elderlyId,
    name: medication?.name ?? "",
    strength: medication?.strength ?? "",
    indication: medication?.indication ?? "",
    use_mode: medication?.use_mode ?? "scheduled",
    doctor: medication?.doctor ?? "",
    facility: medication?.facility ?? "",
    prescribed_on: medication?.prescribed_on ?? null,
    condition_ids: medication?.condition_ids ?? [],
    package_contents: plan?.package_contents ?? (!medication && addPackage ? "" : undefined),
    phases: (plan?.phases ?? [newPhase()]).map((p) => ({
      ...p,
      id: p.id ?? crypto.randomUUID(),
    })),
  }))

  async function submit(
    onSubmit: (payload: CreateMedicationPayload) => Promise<void>
  ) {
    if (loading) return false
    const validation = validateMedicationPayload(formData)
    setError(validation)
    if (validation) return false
    setLoading(true)
    try {
      await onSubmit({
        ...formData,
        name: formData.name.trim(),
        indication: formData.indication.trim(),
      })
      return true
    } catch (cause) {
      setError(errorMessage(cause, "Không thể lưu kế hoạch thuốc"))
      return false
    } finally {
      setLoading(false)
    }
  }
  function updatePhase(index: number, phase: MedicationPhase) {
    setFormData((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) => (i === index ? phase : p)),
    }))
  }
  function addPhase() {
    const last = formData.phases.at(-1)
    if (!last?.end_date) {
      setError(
        "Hãy nhập ngày kết thúc giai đoạn cuối trước khi thêm giai đoạn tiếp theo"
      )
      return
    }
    const next = new Date(`${last.end_date}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    setFormData((prev) => ({
      ...prev,
      phases: [...prev.phases, newPhase(next.toISOString().slice(0, 10))],
    }))
    setError(null)
  }
  return {
    formData,
    setFormData,
    error,
    loading,
    submit,
    updatePhase,
    addPhase,
  }
}
