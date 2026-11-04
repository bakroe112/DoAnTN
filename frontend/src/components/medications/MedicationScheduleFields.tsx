import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { Checkbox } from "@/src/components/ui/checkbox"
import { allDays, type FormSchedule } from "./medication-form-state"

interface Props {
  schedules: FormSchedule[]
  errors: Record<string, string>
  add: () => void
  remove: (index: number) => void
  update: (index: number, schedule: FormSchedule) => void
}

export function MedicationScheduleFields({
  schedules,
  errors,
  add,
  remove,
  update,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Lịch uống thuốc *</Label>
        <Button type="button" variant="outline" size="sm" onClick={add}>
          Thêm lịch
        </Button>
      </div>
      {errors.schedules && (
        <p className="text-sm text-destructive">{errors.schedules}</p>
      )}
      {schedules.map((schedule, index) => (
        <div
          key={schedule.tempId}
          className="space-y-3 rounded-2xl border border-border p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Lịch {index + 1}</span>
            {schedules.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
              >
                Xóa lịch
              </Button>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`time-${index}`}>Giờ uống</Label>
            <Input
              id={`time-${index}`}
              type="time"
              value={schedule.time}
              onChange={(e) =>
                update(index, { ...schedule, time: e.target.value })
              }
              aria-invalid={!!errors[`schedule-${index}-time`]}
            />
            {errors[`schedule-${index}-time`] && (
              <p className="text-sm text-destructive">
                {errors[`schedule-${index}-time`]}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {allDays.map((day) => (
              <div key={day.id} className="flex items-center gap-2">
                <Checkbox
                  id={`${schedule.tempId}-${day.id}`}
                  checked={schedule.days.includes(day.id)}
                  onCheckedChange={() =>
                    update(index, {
                      ...schedule,
                      days: schedule.days.includes(day.id)
                        ? schedule.days.filter((d) => d !== day.id)
                        : [...schedule.days, day.id],
                    })
                  }
                />
                <Label
                  htmlFor={`${schedule.tempId}-${day.id}`}
                  className="cursor-pointer text-sm font-normal"
                >
                  {day.label}
                </Label>
              </div>
            ))}
          </div>
          {errors[`schedule-${index}-days`] && (
            <p className="text-sm text-destructive">
              {errors[`schedule-${index}-days`]}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
