"use client"

import type { Medication, MedicationStatus } from "@/lib/types/medication"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  PencilEdit02Icon,
  Delete02Icon,
  ClockIcon,
} from "@hugeicons/core-free-icons"

interface MedicationCardProps {
  medication: Medication
  canManage?: boolean
  onEdit: (medication: Medication) => void
  onDelete: (id: string) => void
  onStatusUpdate: (id: string, status: MedicationStatus) => void
}

const statusConfig: Record<
  MedicationStatus,
  { variant: "success" | "pending" | "warning" | "destructive"; label: string }
> = {
  TAKEN: { variant: "success", label: "Đã uống" },
  PENDING: { variant: "pending", label: "Chờ uống" },
  SKIPPED: { variant: "warning", label: "Đã bỏ qua" },
  MISSED: { variant: "destructive", label: "Đã bỏ lỡ" },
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
  onEdit,
  onDelete,
  onStatusUpdate,
  canManage = true,
}: MedicationCardProps) {
  const statusInfo = statusConfig[medication.status]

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
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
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
        <Button
          variant="default"
          size="sm"
          onClick={() =>
            onStatusUpdate(
              medication.id,
              medication.status === "PENDING" ? "TAKEN" : medication.status
            )
          }
          className="flex-1"
        >
          {medication.status === "PENDING" ? "Đã uống" : "Cập nhật trạng thái"}
        </Button>
      </CardFooter>
    </Card>
  )
}
