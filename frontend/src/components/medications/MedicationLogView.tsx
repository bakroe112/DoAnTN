"use client"

import type { MedicationLog } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card"
import { MedicationStatusBadge } from "./MedicationStatusBadge"
import { HugeiconsIcon } from "@hugeicons/react"
import { ClockIcon, CalendarIcon } from "@hugeicons/core-free-icons"

interface MedicationLogViewProps {
  logs: MedicationLog[]
}

export function MedicationLogView({ logs }: MedicationLogViewProps) {
  if (logs.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 rounded-full bg-muted p-3">
            <HugeiconsIcon
              icon={CalendarIcon}
              className="h-6 w-6 text-muted-foreground"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Chưa có lịch sử uống thuốc
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const scheduled = formatMedicationDateTime(log.scheduled_time)
        const actual = log.actual_time
          ? formatMedicationDateTime(log.actual_time)
          : null

        return (
          <Card key={log.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base font-medium">
                  {log.medication_name}
                </CardTitle>
                <MedicationStatusBadge status={log.status} />
              </div>
            </CardHeader>

            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <HugeiconsIcon
                  icon={ClockIcon}
                  className="h-4 w-4 text-muted-foreground"
                />
                <span>
                  {log.scheduled_time_verified
                    ? `Lịch hẹn: ${scheduled.date} • ${scheduled.time}`
                    : "Giờ hẹn chưa xác định (dữ liệu cũ)"}
                </span>
              </div>

              {actual && (
                <div className="flex items-center gap-2 text-sm">
                  <HugeiconsIcon
                    icon={ClockIcon}
                    className="h-4 w-4 text-muted-foreground"
                  />
                  <span className="text-muted-foreground">
                    Thời gian thực tế:
                  </span>
                  <span>
                    {actual.date} • {actual.time}
                  </span>
                </div>
              )}

              {log.notes && (
                <div className="rounded-lg bg-muted/30 p-2 text-sm">
                  <p className="mb-1 text-muted-foreground">Ghi chú:</p>
                  <p>{log.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
