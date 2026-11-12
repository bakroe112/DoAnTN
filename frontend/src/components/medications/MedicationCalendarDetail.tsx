import type { ScheduledDose } from "@/lib/types/medication"
import {
  formatMedicationDateTime,
  isDoseOverdue,
  isDoseToday,
} from "@/lib/medication-doses"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { MedicationStatusBadge } from "./MedicationStatusBadge"

interface Props {
  dose: ScheduledDose
  doses: ScheduledDose[]
  now: Date
  onClose: () => void
  onRecord: (dose: ScheduledDose) => void
}

export function MedicationCalendarDetail({
  dose,
  doses,
  now,
  onClose,
  onRecord,
}: Props) {
  const { date, time } = formatMedicationDateTime(dose.scheduled_time)
  const current = isDoseToday(dose, now)
    ? doses.find(
        (item) =>
          item.medication_id === dose.medication_id &&
          item.schedule_id === dose.schedule_id &&
          +new Date(item.scheduled_time) === +new Date(dose.scheduled_time)
      )
    : undefined
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{dose.medication_name}</DialogTitle>
          <DialogDescription>
            {date} · {time} (giờ Việt Nam)
          </DialogDescription>
        </DialogHeader>
        <MedicationStatusBadge status={dose.status} />
        <p className="text-sm">
          <span className="font-medium">Liều: </span>
          {dose.dosage}
        </p>
        {dose.instructions && (
          <p className="text-sm whitespace-pre-wrap">
            <span className="font-medium">Hướng dẫn: </span>
            {dose.instructions}
          </p>
        )}
        {dose.log?.actual_time && (
          <p className="text-sm">
            Thực tế:{" "}
            {Object.values(formatMedicationDateTime(dose.log.actual_time)).join(
              " · "
            )}
          </p>
        )}
        {dose.log?.notes && (
          <p className="text-sm whitespace-pre-wrap">
            Ghi chú: {dose.log.notes}
          </p>
        )}
        {isDoseOverdue(dose, now) && (
          <p className="text-sm text-risk-medium">Quá giờ, chưa xác nhận</p>
        )}
        {current ? (
          <Button
            onClick={() => {
              onClose()
              onRecord(current)
            }}
          >
            {current.status === "PENDING" ? "Đã uống" : "Cập nhật trạng thái"}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Chỉ ghi nhận các liều trong lịch uống hôm nay.
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
