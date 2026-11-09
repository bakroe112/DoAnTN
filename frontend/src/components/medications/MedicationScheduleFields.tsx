import type { MedicationPhase } from "@/lib/types/medication"
import { weekdays } from "@/lib/medication-validation"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { newSchedule } from "./medication-form-state"

export function MedicationScheduleFields({
  phase,
  onChange,
}: {
  phase: MedicationPhase
  onChange: (value: MedicationPhase) => void
}) {
  const update = (
    index: number,
    value: Partial<MedicationPhase["schedules"][number]>
  ) =>
    onChange({
      ...phase,
      schedules: phase.schedules.map((s, i) =>
        i === index ? { ...s, ...value } : s
      ),
    })
  return (
    <div className="space-y-3">
      {phase.schedules.map((slot, index) => (
        <div
          key={slot.id ?? index}
          className="space-y-3 rounded-lg bg-muted/30 p-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              Giờ uống *
              <Input
                required
                type="time"
                value={slot.time}
                onChange={(e) => update(index, { time: e.target.value })}
              />
            </label>
            <label className="space-y-1 text-sm">
              Liều mỗi lần *
              <Input
                required
                value={slot.dosage}
                placeholder="VD: 1 viên"
                onChange={(e) => update(index, { dosage: e.target.value })}
              />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            Hướng dẫn tại khung giờ này
            <Input
              value={slot.instructions}
              onChange={(e) => update(index, { instructions: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            {weekdays.map((day, i) => (
              <label key={day} className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={slot.days.includes(day)}
                  onChange={(e) =>
                    update(index, {
                      days: e.target.checked
                        ? [...slot.days, day]
                        : slot.days.filter((d) => d !== day),
                    })
                  }
                />
                {i === 6 ? "CN" : `T${i + 2}`}
              </label>
            ))}
          </div>
          {phase.schedules.length > 1 && (
            <Button
              type="button"
              variant="destructive-outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...phase,
                  schedules: phase.schedules.filter((_, i) => i !== index),
                })
              }
            >
              Bỏ khung giờ
            </Button>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="primary-outline"
        onClick={() =>
          onChange({ ...phase, schedules: [...phase.schedules, newSchedule()] })
        }
      >
        Thêm khung giờ
      </Button>
    </div>
  )
}
