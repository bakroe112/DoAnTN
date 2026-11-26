import { useRef, useState } from "react"
import type { Medication } from "@/lib/types/medication"
import { localDateKey, phaseAt, planAt } from "@/lib/medication-plan"
import { recordPrnIntake } from "@/lib/services/medication/writes"
import { errorMessage } from "@/lib/utils/error-message"
import {
  PersistentDialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog"
import { Textarea } from "@/src/components/ui/textarea"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormActions } from "@/src/components/ui/form-actions"

export function PrnIntakeDialog({
  medication: med,
  canRecord,
  onClose,
  onChanged,
}: {
  medication: Medication
  canRecord: boolean
  onClose: () => void
  onChanged: () => Promise<void>
}) {
  const [requestId] = useState(() => crypto.randomUUID())
  const [reason, setReason] = useState("")
  const [notes, setNotes] = useState("")
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const phase = phaseAt(planAt(med.plans, new Date()), localDateKey(new Date()))
  async function record() {
    if (inFlight.current || !canRecord || !phase) return
    inFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await recordPrnIntake(med.id, requestId, reason, notes)
      onClose()
      await onChanged()
    } catch (cause) {
      setError(errorMessage(cause, "Không thể ghi nhận lần dùng"))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ghi nhận dùng khi cần: {med.name}</DialogTitle>
          <DialogDescription>
            Ghi nhận đã dùng tại thời điểm hiện tại. Hệ thống kiểm tra lại đợt
            dùng và giới hạn trước khi lưu.
          </DialogDescription>
        </DialogHeader>
        {phase && (
          <div className="space-y-1 rounded-lg bg-muted/40 p-3 text-sm">
            <p>Điều kiện: {phase.condition}</p>
            <p>Liều mỗi lần: {phase.dosage}</p>
            <p>{phase.instructions}</p>
            {phase.max_doses_per_day && (
              <p>Tối đa {phase.max_doses_per_day} lần / ngày</p>
            )}
            {phase.min_interval_hours && (
              <p>Cách nhau ít nhất {phase.min_interval_hours} giờ</p>
            )}
          </div>
        )}
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void record()
          }}
        >
          <fieldset disabled={busy} className="space-y-3">
            <FormField label="Lý do / triệu chứng khi dùng *">
              <Textarea
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </FormField>
            <FormField label="Ghi chú">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
          </fieldset>
          <FeedbackMessage>{error}</FeedbackMessage>
          {!canRecord && (
            <FeedbackMessage variant="info">
              Hiện chưa thể ghi nhận dùng thuốc này.
            </FeedbackMessage>
          )}
          <FormActions
            busy={busy}
            disabled={!canRecord || !phase}
            confirmLabel="Xác nhận đã dùng"
            busyLabel="Đang ghi nhận..."
            onCancel={onClose}
            className="flex justify-end gap-2"
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
