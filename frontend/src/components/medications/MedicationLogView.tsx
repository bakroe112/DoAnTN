"use client"

import type { MedicationLog, MedicationStatus } from "@/lib/types/medication"
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import { ClockIcon, CalendarIcon } from "@hugeicons/core-free-icons"

interface MedicationLogViewProps {
  logs: MedicationLog[]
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

export function MedicationLogView({ logs }: MedicationLogViewProps) {
  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString)
    return {
      date: date.toLocaleDateString("vi-VN", {
        weekday: "short",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
      time: date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }
  }

  if (logs.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="rounded-full bg-muted p-3 mb-4">
            <HugeiconsIcon
              icon={CalendarIcon}
              className="h-6 w-6 text-muted-foreground"
            />
          </div>
          <p className="text-muted-foreground text-sm">
            Chưa có lịch sử uống thuốc
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const scheduled = formatDateTime(log.scheduled_time)
        const actual = log.actual_time ? formatDateTime(log.actual_time) : null
        const statusInfo = statusConfig[log.status]

        return (
          <Card key={log.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base font-medium">
                  {log.medication_name}
                </CardTitle>
                <Badge variant={statusInfo.variant} className="shrink-0">
                  {statusInfo.label}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <HugeiconsIcon
                  icon={ClockIcon}
                  className="h-4 w-4 text-muted-foreground"
                />
                <span className="text-muted-foreground">Lịch hẹn:</span>
                <span>
                  {scheduled.date} • {scheduled.time}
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
                <div className="text-sm bg-muted/30 rounded-lg p-2">
                  <p className="text-muted-foreground mb-1">Ghi chú:</p>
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
