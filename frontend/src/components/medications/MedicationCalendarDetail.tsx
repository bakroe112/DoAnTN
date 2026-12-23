import type { ScheduledDose } from "@/lib/types/medication"
import {
  formatMedicationDateTime,
  isDoseOverdue,
  isDoseToday,
} from "@/lib/medication-doses"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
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
        <DetailsList
          layout="list"
          items={[
            { label: "Liều", value: dose.dosage, numeric: true },
            ...(dose.package_contents
              ? [{
                  label: "Thuốc trong toa / gói",
                  value: <span className="whitespace-pre-wrap">{dose.package_contents}</span>,
                }]
              : []),
            ...(dose.instructions
              ? [{ label: "Hướng dẫn", value: dose.instructions }]
              : []),
            ...(dose.log?.actual_time
              ? [
                  {
                    label: "Thời gian thực tế",
                    value: Object.values(
                      formatMedicationDateTime(dose.log.actual_time)
                    ).join(" · "),
                    numeric: true,
                  },
                ]
              : []),
            ...(dose.log?.notes
              ? [{ label: "Ghi chú", value: dose.log.notes }]
              : []),
          ]}
        />
        {isDoseOverdue(dose, now) && (
          <p className="text-sm font-medium text-warning-ink">
            Quá giờ, chưa xác nhận
          </p>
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
