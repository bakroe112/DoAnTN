"use client"

import type { Medication, ScheduledDose } from "@/lib/types/medication"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card"
import { TodayMedicationDoses } from "./TodayMedicationDoses"
import { Button } from "@/src/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  PencilEdit02Icon,
  Delete02Icon,
  ClockIcon,
} from "@hugeicons/core-free-icons"

interface MedicationCardProps {
  medication: Medication
  doses: ScheduledDose[]
  now: Date
  canManage?: boolean
  onEdit: (medication: Medication) => void
  onDelete: (id: string) => void
  onRecord: (dose: ScheduledDose) => void
}

const daysInVietnamese: Record<string, string> = {
  monday: "T2",
  tuesday: "T3",
  wednesday: "T4",
  thursday: "T5",
  friday: "T6",
  saturday: "T7",
  sunday: "CN",
}

export function MedicationCard({
  medication,
  doses,
  now,
  onEdit,
  onDelete,
  onRecord,
  canManage = true,
}: MedicationCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-lg">{medication.name}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {medication.dosage}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div>
          <p className="text-sm text-muted-foreground">Hướng dẫn:</p>
          <p className="text-sm">{medication.instructions}</p>
        </div>

        <div>
          <p className="mb-2 text-sm text-muted-foreground">Lịch uống:</p>
          <div className="space-y-2">
            {medication.schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="flex items-center gap-2 rounded-lg bg-muted/30 p-2 text-sm"
              >
                <HugeiconsIcon
                  icon={ClockIcon}
                  className="h-4 w-4 text-muted-foreground"
                />
                <span className="font-medium">{schedule.time}</span>
                <span className="text-muted-foreground">•</span>
                <div className="flex gap-1">
                  {schedule.days.map((day) => (
                    <span
                      key={day}
                      className="rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary"
                    >
                      {daysInVietnamese[day]}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <TodayMedicationDoses doses={doses} now={now} onRecord={onRecord} />
      </CardContent>

      <CardFooter className="flex gap-2 pt-3">
        {canManage && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(medication)}
            className="flex-1"
          >
            <HugeiconsIcon icon={PencilEdit02Icon} />
            Sửa
          </Button>
        )}
        {canManage && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onDelete(medication.id)}
            className="flex-1"
          >
            <HugeiconsIcon icon={Delete02Icon} />
            Xóa
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
