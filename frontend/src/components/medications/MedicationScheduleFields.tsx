import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { MedicationPhase } from "@/lib/types/medication"
import { weekdays } from "@/lib/medication-validation"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { newSchedule } from "./medication-form-state"
import { FormField } from "@/src/components/ui/form-field"
import { Checkbox } from "@/src/components/ui/checkbox"

export function MedicationScheduleFields({
  phase,
  isPackage,
  onChange,
}: {
  phase: MedicationPhase
  isPackage: boolean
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
            <FormField label="Giờ uống *">
              <Input
                required
                type="time"
                value={slot.time}
                onChange={(e) => update(index, { time: e.target.value })}
              />
            </FormField>
            <FormField label="Liều mỗi lần *">
              <Input
                required
                value={slot.dosage}
                placeholder={isPackage ? "Ví dụ 1 gói" : "Ví dụ 2 viên, ½ viên hoặc 5 mL"}
                onChange={(e) => update(index, { dosage: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Hướng dẫn tại khung giờ này">
            <Input
              value={slot.instructions}
              onChange={(e) => update(index, { instructions: e.target.value })}
            />
          </FormField>
          <div className="flex flex-wrap gap-3">
            {weekdays.map((day, i) => (
              <label key={day} className="flex items-center gap-1 text-sm">
                <Checkbox
                  checked={slot.days.includes(day)}
                  onCheckedChange={(checked) =>
                    update(index, {
                      days: checked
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
            <IconButton
              type="button"
              variant="destructive-outline"
              size="icon-sm"
              onClick={() =>
                onChange({
                  ...phase,
                  schedules: phase.schedules.filter((_, i) => i !== index),
                })
              }
              icon={Cancel01Icon}
              label={`Bỏ khung giờ ${index + 1}`}
            />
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
