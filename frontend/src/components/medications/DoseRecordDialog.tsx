import { useRef, useState } from "react"
import type { MedicationStatus, ScheduledDose } from "@/lib/types/medication"
import { isDoseToday } from "@/lib/medication-doses"
import { recordMedicationIntake } from "@/lib/services/medication"
import { StatusUpdateDialog } from "./StatusUpdateDialog"

interface Props {
  dose: ScheduledDose
  doses: ScheduledDose[]
  onClose: () => void
  onReload: () => Promise<void>
}

export function DoseRecordDialog({ dose, doses, onClose, onReload }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)

  async function record(status: MedicationStatus, notes?: string) {
    if (inFlight.current) return
    if (
      !isDoseToday(dose, new Date()) ||
      !doses.some(
        (current) =>
          current.medication_id === dose.medication_id &&
          current.schedule_id === dose.schedule_id &&
          current.scheduled_time === dose.scheduled_time
      )
    ) {
      setError(
        "Lịch uống đã thay đổi hoặc đã sang ngày mới. Vui lòng tải lại lịch."
      )
      return
    }
    inFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await recordMedicationIntake(dose, status, notes)
    } catch (cause) {
      const code = (cause as { code?: string })?.code
      setError(
        code === "22023"
          ? "Lịch uống đã thay đổi hoặc đã sang ngày mới. Vui lòng tải lại lịch."
          : "Không thể ghi nhận việc uống thuốc. Vui lòng kiểm tra kết nối, quyền truy cập và thử lại."
      )
      inFlight.current = false
      setBusy(false)
      return
    }
    onClose()
    await onReload()
  }

  return (
    <StatusUpdateDialog
      open
      onOpenChange={(open) => {
        if (!open && !inFlight.current) onClose()
      }}
      onConfirm={record}
      loading={busy}
      medicationName={`${dose.medication_name} (${dose.dosage})`}
      scheduledTime={dose.scheduled_time}
      initialNotes={dose.log?.notes}
      currentStatus={dose.status === "PENDING" ? "TAKEN" : dose.status}
      error={error}
      onReload={() => {
        onClose()
        void onReload()
      }}
    />
  )
}
