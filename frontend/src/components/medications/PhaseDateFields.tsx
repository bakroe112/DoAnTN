import { useState } from "react"
import type { MedicationPhase } from "@/lib/types/medication"
import { durationEnd } from "@/lib/medication-plan"
import { Input } from "@/src/components/ui/input"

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
      <label className="space-y-1 text-sm">
        Ngày bắt đầu *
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
      </label>
      <label className="space-y-1 text-sm">
        Thời hạn dùng
        <select
          value={mode}
          className="block h-9 w-full rounded-lg border bg-background px-3"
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
        </select>
      </label>
      {mode === "duration" && (
        <div className="flex gap-2 sm:col-span-2">
          <label className="flex-1 text-sm">
            Thời lượng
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
          </label>
          <label className="flex-1 text-sm">
            Đơn vị
            <select
              value={unit}
              className="block h-9 w-full rounded-lg border bg-background px-3"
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
            </select>
          </label>
        </div>
      )}
      {mode !== "longterm" && (
        <label className="space-y-1 text-sm sm:col-span-2">
          Ngày kết thúc (có dùng trong ngày này) *
          <Input
            required
            type="date"
            min={phase.start_date}
            readOnly={mode === "duration"}
            value={phase.end_date ?? ""}
            onChange={(e) => onChange({ ...phase, end_date: e.target.value })}
          />
        </label>
      )}
    </div>
  )
}
