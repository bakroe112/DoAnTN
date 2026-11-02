"use client"

import { useState, useEffect } from "react"
import type { Medication, MedicationSchedule, MedicationStatus, CreateMedicationPayload } from "@/lib/types/medication"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { Label } from "@/src/components/ui/label"
import { Checkbox } from "@/src/components/ui/checkbox"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons"

interface MedicationFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  medication?: Medication | null
  onSubmit: (data: CreateMedicationPayload) => Promise<void>
}

// Schedule tạm trong form — không cần medication_id, dùng tempId để key React
type FormSchedule = { tempId: string; time: string; days: string[] }

const allDays = [
  { id: "monday", label: "Thứ 2" },
  { id: "tuesday", label: "Thứ 3" },
  { id: "wednesday", label: "Thứ 4" },
  { id: "thursday", label: "Thứ 5" },
  { id: "friday", label: "Thứ 6" },
  { id: "saturday", label: "Thứ 7" },
  { id: "sunday", label: "Chủ nhật" },
]

export function MedicationForm({
  open,
  onOpenChange,
  medication,
  onSubmit,
}: MedicationFormProps) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [formData, setFormData] = useState<{
    name: string
    dosage: string
    instructions: string
    status: MedicationStatus
    schedules: FormSchedule[]
  }>({
    name: "",
    dosage: "",
    instructions: "",
    status: "PENDING",
    schedules: [
      {
        tempId: `temp-${Date.now()}`,
        time: "08:00",
        days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
      },
    ],
  })

  useEffect(() => {
    if (medication) {
      setFormData({
        name: medication.name,
        dosage: medication.dosage,
        instructions: medication.instructions,
        status: medication.status,
        schedules: medication.schedules.map((s) => ({
          tempId: s.id,
          time: s.time,
          days: s.days,
        })),
      })
    } else {
      setFormData({
        name: "",
        dosage: "",
        instructions: "",
        status: "PENDING",
        schedules: [
          {
            tempId: `temp-${Date.now()}`,
            time: "08:00",
            days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
          },
        ],
      })
    }
    setErrors({})
  }, [medication, open])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Tên thuốc không được để trống"
    }

    if (!formData.dosage.trim()) {
      newErrors.dosage = "Liều lượng không được để trống"
    }

    if (!formData.instructions.trim()) {
      newErrors.instructions = "Hướng dẫn không được để trống"
    }

    if (formData.schedules.length === 0) {
      newErrors.schedules = "Phải có ít nhất một lịch uống thuốc"
    }

    formData.schedules.forEach((schedule, index) => {
      if (!schedule.time) {
        newErrors[`schedule-${index}-time`] = "Giờ uống không được để trống"
      }
      if (schedule.days.length === 0) {
        newErrors[`schedule-${index}-days`] = "Phải chọn ít nhất một ngày"
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) {
      return
    }

    setLoading(true)
    try {
      const payload: CreateMedicationPayload = {
        name: formData.name,
        dosage: formData.dosage,
        instructions: formData.instructions,
        status: formData.status,
        schedules: formData.schedules.map(({ time, days }) => ({ time, days })),
      }
      await onSubmit(payload)
      onOpenChange(false)
    } catch (error) {
      console.error("Failed to submit medication:", error)
    } finally {
      setLoading(false)
    }
  }

  const addSchedule = () => {
    setFormData({
      ...formData,
      schedules: [
        ...formData.schedules,
        {
          tempId: `temp-${Date.now()}`,
          time: "08:00",
          days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        },
      ],
    })
  }

  const removeSchedule = (index: number) => {
    setFormData({
      ...formData,
      schedules: formData.schedules.filter((_, i) => i !== index),
    })
  }

  const updateSchedule = (
    index: number,
    field: "time" | "days",
    value: string | string[]
  ) => {
    const newSchedules = [...formData.schedules]
    if (field === "time") {
      newSchedules[index].time = value as string
    } else {
      newSchedules[index].days = value as string[]
    }
    setFormData({ ...formData, schedules: newSchedules })
  }

  const toggleDay = (scheduleIndex: number, day: string) => {
    const schedule = formData.schedules[scheduleIndex]
    const newDays = schedule.days.includes(day)
      ? schedule.days.filter((d) => d !== day)
      : [...schedule.days, day]
    updateSchedule(scheduleIndex, "days", newDays)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {medication ? "Sửa thông tin thuốc" : "Thêm thuốc mới"}
          </DialogTitle>
          <DialogDescription>
            Điền đầy đủ thông tin về thuốc và lịch uống thuốc
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Tên thuốc *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="VD: Aspirin 100mg"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dosage">Liều lượng *</Label>
            <Input
              id="dosage"
              value={formData.dosage}
              onChange={(e) =>
                setFormData({ ...formData, dosage: e.target.value })
              }
              placeholder="VD: 1 viên, 2 viên"
              aria-invalid={!!errors.dosage}
            />
            {errors.dosage && (
              <p className="text-sm text-destructive">{errors.dosage}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Hướng dẫn sử dụng *</Label>
            <Textarea
              id="instructions"
              value={formData.instructions}
              onChange={(e) =>
                setFormData({ ...formData, instructions: e.target.value })
              }
              placeholder="VD: Uống sau bữa ăn sáng"
              rows={3}
              aria-invalid={!!errors.instructions}
            />
            {errors.instructions && (
              <p className="text-sm text-destructive">{errors.instructions}</p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Lịch uống thuốc *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSchedule}
              >
                <HugeiconsIcon icon={Add01Icon} />
                Thêm lịch
              </Button>
            </div>

            {errors.schedules && (
              <p className="text-sm text-destructive">{errors.schedules}</p>
            )}

            <div className="space-y-3">
              {formData.schedules.map((schedule, index) => (
                <div
                  key={schedule.tempId}
                  className="border border-border rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">
                      Lịch {index + 1}
                    </Label>
                    {formData.schedules.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeSchedule(index)}
                      >
                        <HugeiconsIcon icon={Delete02Icon} />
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
                        updateSchedule(index, "time", e.target.value)
                      }
                      aria-invalid={!!errors[`schedule-${index}-time`]}
                    />
                    {errors[`schedule-${index}-time`] && (
                      <p className="text-sm text-destructive">
                        {errors[`schedule-${index}-time`]}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Các ngày trong tuần</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {allDays.map((day) => (
                        <div key={day.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`${schedule.tempId}-${day.id}`}
                            checked={schedule.days.includes(day.id)}
                            onCheckedChange={() => toggleDay(index, day.id)}
                          />
                          <Label
                            htmlFor={`${schedule.tempId}-${day.id}`}
                            className="text-sm font-normal cursor-pointer"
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
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Đang lưu..." : medication ? "Cập nhật" : "Thêm thuốc"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
