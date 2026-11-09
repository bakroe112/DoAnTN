import type { ScheduledDose } from "@/lib/types/medication"
import { isDoseOverdue } from "@/lib/medication-doses"
import { Button } from "@/src/components/ui/button"
import { MedicationStatusBadge } from "./MedicationStatusBadge"
import { EmptyState } from "@/src/components/ui/resource-state"

interface Props {
  doses: ScheduledDose[]
  now: Date
  onRecord: (dose: ScheduledDose) => void
}

export function TodayMedicationDoses({ doses, now, onRecord }: Props) {
  return (
    <div className="space-y-2 border-t pt-3">
      <p className="text-sm font-medium">Liều hôm nay</p>
      {!doses.length && <EmptyState description="Hôm nay không có lịch uống" />}
      {doses.map((dose) => (
        <div
          key={dose.scheduled_time}
          className="space-y-2 rounded-lg bg-muted/30 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{dose.time}</span>
            <MedicationStatusBadge status={dose.status} />
          </div>
          <p className="text-sm font-medium">Liều: {dose.dosage}</p>
          {dose.instructions && (
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">
              {dose.instructions}
            </p>
          )}
          {isDoseOverdue(dose, now) && (
            <p className="text-xs text-risk-medium">Quá giờ, chưa xác nhận</p>
          )}
          <Button
            size="sm"
            variant={dose.status === "PENDING" ? "default" : "outline"}
            className="w-full"
            onClick={() => onRecord(dose)}
            aria-label={`Ghi nhận ${dose.medication_name} lúc ${dose.time}`}
          >
            {dose.status === "PENDING" ? "Đã uống" : "Cập nhật trạng thái"}
          </Button>
        </div>
      ))}
    </div>
  )
}
