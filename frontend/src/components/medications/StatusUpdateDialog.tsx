"use client"

import { useState } from "react"
import { NativeSelect } from "@/src/components/ui/native-select"
import type { MedicationStatus } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import {
  PersistentDialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { Textarea } from "@/src/components/ui/textarea"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { DialogActions } from "@/src/components/ui/form-actions"

interface StatusUpdateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (status: MedicationStatus, notes?: string) => void
  loading: boolean
  medicationName?: string
  currentStatus?: MedicationStatus
  scheduledTime: string
  initialNotes?: string | null
  onReload: () => void
  error?: string | null
}

const statusOptions: { value: MedicationStatus; label: string }[] = [
  { value: "PENDING", label: "Chờ uống" },
  { value: "TAKEN", label: "Đã uống" },
  { value: "SKIPPED", label: "Đã bỏ qua" },
  { value: "MISSED", label: "Đã bỏ lỡ" },
]

export function StatusUpdateDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
  medicationName,
  currentStatus = "PENDING",
  scheduledTime,
  initialNotes,
  onReload,
  error,
}: StatusUpdateDialogProps) {
  const [status, setStatus] = useState<MedicationStatus>(currentStatus)
  const [notes, setNotes] = useState(initialNotes ?? "")
  const scheduled = formatMedicationDateTime(scheduledTime)

  const handleConfirm = () => {
    onConfirm(status, notes.trim() || undefined)
  }

  return (
    <PersistentDialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cập nhật trạng thái</DialogTitle>
          <DialogDescription>
            Cập nhật trạng thái uống thuốc{" "}
            {medicationName && (
              <span className="font-medium text-foreground">
                &quot;{medicationName}&quot;
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <fieldset disabled={loading} className="space-y-4">
          <dl className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-surface-secondary p-3">
            <dt className="text-sm text-muted-foreground">Lịch uống</dt>
            <dd>
              <time
                dateTime={scheduledTime}
                className="font-semibold tabular-nums"
              >
                {scheduled.time} · {scheduled.date}
              </time>
            </dd>
          </dl>
          <FormField label="Trạng thái" htmlFor="status">
            <NativeSelect
              id="status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as MedicationStatus)
              }
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <FormField
            className="space-y-2"
            label="Ghi chú (tùy chọn)"
            htmlFor="notes"
          >
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Thêm ghi chú về việc uống thuốc..."
              rows={3}
            />
          </FormField>
        </fieldset>

        <FeedbackMessage>{error}</FeedbackMessage>
        <DialogActions
          busy={loading}
          disabled={loading}
          confirmLabel={"Cập nhật"}
          busyLabel={"Đang cập nhật..."}
          onCancel={() => onOpenChange(false)}
          onConfirm={handleConfirm}
        >
          {error && (
            <Button variant="outline" onClick={onReload} disabled={loading}>
              Tải lại lịch
            </Button>
          )}
        </DialogActions>
      </DialogContent>
    </PersistentDialog>
  )
}
