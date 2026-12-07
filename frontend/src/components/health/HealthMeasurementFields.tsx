import { useId } from "react"
import type { HealthMeasurements } from "@/lib/types/health"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"

const fields = [
  {
    key: "blood_pressure_systolic",
    label: "Huyết áp tâm thu (mmHg)",
    decimal: false,
  },
  {
    key: "blood_pressure_diastolic",
    label: "Huyết áp tâm trương (mmHg)",
    decimal: false,
  },
  { key: "temperature_c", label: "Nhiệt độ (°C)", decimal: true },
  { key: "pulse_bpm", label: "Nhịp tim (nhịp/phút)", decimal: false },
  {
    key: "capillary_glucose_mmol_l",
    label: "Đường huyết mao mạch (mmol/L)",
    decimal: true,
  },
  { key: "weight_kg", label: "Cân nặng (kg)", decimal: true },
  { key: "height_cm", label: "Chiều cao (cm)", decimal: true },
] as const

export type MeasurementError = { field: keyof HealthMeasurements; message: string }

export function readHealthMeasurements(
  data: FormData
):
  | { measurements: HealthMeasurements; error?: never }
  | { error: MeasurementError; measurements?: never } {
  const measurements: HealthMeasurements = {
    weight_kg: null,
    height_cm: null,
    blood_pressure_systolic: null,
    blood_pressure_diastolic: null,
    temperature_c: null,
    pulse_bpm: null,
    capillary_glucose_mmol_l: null,
  }
  for (const { key, label, decimal } of fields) {
    const raw = String(data.get(key) ?? "").trim()
    if (!raw) continue
    const value = Number(raw.replace(",", "."))
    const format = decimal ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/
    if (!format.test(raw) || value <= 0 || value > (decimal ? 999999.99 : 32767)) {
      const expected = decimal
        ? "số dương có tối đa hai chữ số thập phân"
        : "số nguyên dương"
      return { error: { field: key, message: `Nhập ${label.toLowerCase()} dưới dạng ${expected} hợp lệ.` } }
    }
    measurements[key] = value
  }
  const { blood_pressure_systolic: systolic, blood_pressure_diastolic: diastolic } =
    measurements
  if ((systolic === null) !== (diastolic === null)) {
    return {
      error: {
        field: systolic === null ? "blood_pressure_systolic" : "blood_pressure_diastolic",
        message: "Vui lòng nhập cả huyết áp tâm thu và tâm trương, hoặc để trống cả hai.",
      },
    }
  }
  return { measurements }
}

export function HealthMeasurementFields({
  measurements,
  error,
  onChange,
}: {
  measurements: HealthMeasurements
  error: MeasurementError | null
  onChange: () => void
}) {
  const errorId = useId()
  return (
    <section className="space-y-4 px-4 py-3 sm:px-5">
      <h3 className="text-lg font-semibold">Chỉ số sức khỏe</h3>
      <div className="grid gap-4 @min-[25rem]/profile-content:grid-cols-2">
        {fields.map(({ key, label, decimal }) => (
          <FormField key={key} label={label}>
            <Input
              name={key}
              inputMode={decimal ? "decimal" : "numeric"}
              defaultValue={measurements[key] ?? ""}
              aria-invalid={error?.field === key || undefined}
              aria-describedby={error?.field === key ? errorId : undefined}
              onChange={onChange}
            />
          </FormField>
        ))}
      </div>
      <FeedbackMessage id={errorId}>{error?.message}</FeedbackMessage>
    </section>
  )
}
