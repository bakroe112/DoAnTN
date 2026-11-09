import { useState } from "react"
import type { MedicationPhase } from "@/lib/types/medication"
import { durationEnd } from "@/lib/medication-plan"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"

export function PhaseDateFields({
  phase,
  onChange,
}: {
  phase: MedicationPhase
  onChange: (value: MedicationPhase) => void
}) {
  const [mode, setMode] = useState(phase.end_date ? "date" : "longterm")
  const [count, setCount] = useState(1)
  const [unit, setUnit] = useState<"days" | "months">("days")
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <FormField label="Ngày bắt đầu *">
        <Input
          required
          type="date"
          value={phase.start_date}
          onChange={(e) =>
            onChange({
              ...phase,
              start_date: e.target.value,
              end_date:
                mode === "duration"
                  ? durationEnd(e.target.value, count, unit)
                  : phase.end_date,
            })
          }
        />
      </FormField>
      <FormField label="Thời hạn dùng">
        <NativeSelect
          value={mode}
          onChange={(e) => {
            setMode(e.target.value)
            onChange({
              ...phase,
              end_date:
                e.target.value === "longterm"
                  ? null
                  : e.target.value === "duration"
                    ? durationEnd(phase.start_date, count, unit)
                    : (phase.end_date ?? phase.start_date),
            })
          }}
        >
          <option value="longterm">Dùng dài hạn</option>
          <option value="date">Đến ngày cụ thể</option>
          <option value="duration">Theo số ngày / tháng</option>
        </NativeSelect>
      </FormField>
      {mode === "duration" && (
        <div className="flex gap-2 sm:col-span-2">
          <FormField className="flex-1" label="Thời lượng">
            <Input
              required
              type="number"
              min={1}
              step={1}
              value={count}
              onChange={(e) => {
                const n = Number(e.target.value)
                setCount(n)
                onChange({
                  ...phase,
                  end_date: durationEnd(phase.start_date, n, unit),
                })
              }}
            />
          </FormField>
          <FormField className="flex-1" label="Đơn vị">
            <NativeSelect
              value={unit}
              onChange={(e) => {
                const u = e.target.value as typeof unit
                setUnit(u)
                onChange({
                  ...phase,
                  end_date: durationEnd(phase.start_date, count, u),
                })
              }}
            >
              <option value="days">Ngày</option>
              <option value="months">Tháng lịch</option>
            </NativeSelect>
          </FormField>
        </div>
      )}
      {mode !== "longterm" && (
        <FormField
          className="sm:col-span-2"
          label="Ngày kết thúc (có dùng trong ngày này) *"
        >
          <Input
            required
            type="date"
            min={phase.start_date}
            readOnly={mode === "duration"}
            value={phase.end_date ?? ""}
            onChange={(e) => onChange({ ...phase, end_date: e.target.value })}
          />
        </FormField>
      )}
    </div>
  )
}
