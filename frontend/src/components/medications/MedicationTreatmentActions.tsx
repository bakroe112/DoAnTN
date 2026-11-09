import { useState } from "react"
import type { Medication } from "@/lib/types/medication"
import { updateMedication } from "@/lib/services/medication"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function MedicationTreatmentActions({
  medication: med,
  onChanged,
}: {
  medication: Medication
  onChanged: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const actionLabel = {
    active: "Tạm ngừng",
    paused: "Tiếp tục dùng",
    stopped: "Khôi phục",
  }[med.treatment_state]
  async function toggle() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await updateMedication(med.id, {
        treatment_state: med.treatment_state === "active" ? "paused" : "active",
      })
      await onChanged()
    } catch (cause) {
      setError(errorMessage(cause, "Không thể đổi trạng thái điều trị"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2">
      <Button
        size="sm"
        variant={
          med.treatment_state === "active" ? "warning" : "primary-outline"
        }
        disabled={busy}
        onClick={() => void toggle()}
      >
        {busy ? "Đang lưu..." : actionLabel}
      </Button>
      {med.treatment_state === "stopped" && (
        <p className="text-xs text-muted-foreground">
          Khôi phục giữ nguyên thời hạn dùng. Nếu đã hết đợt, hãy cập nhật kế
          hoạch.
        </p>
      )}
      <FeedbackMessage className="text-xs">{error}</FeedbackMessage>
    </div>
  )
}
