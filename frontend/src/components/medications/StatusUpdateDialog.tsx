"use client"

import { useState } from "react"
import type { MedicationStatus } from "@/lib/types/medication"
import { formatMedicationDateTime } from "@/lib/medication-doses"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { Label } from "@/src/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/src/components/ui/textarea"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"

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

  const selectedLabel =
    statusOptions.find((opt) => opt.value === status)?.label ||
    "Chọn trạng thái"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
          <p className="text-sm">
            Lịch hẹn: {scheduled.date} • {scheduled.time}
          </p>
          <div className="space-y-2">
            <Label htmlFor="status">Trạng thái</Label>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    className="w-full justify-between"
                  />
                }
              >
                {selectedLabel}
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  className="h-4 w-4 opacity-50"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-full">
                {statusOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => setStatus(option.value)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Ghi chú (tùy chọn)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Thêm ghi chú về việc uống thuốc..."
              rows={3}
            />
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          {error && (
            <Button variant="outline" onClick={onReload} disabled={loading}>
              Tải lại lịch
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={loading}>
            {loading ? "Đang cập nhật..." : "Cập nhật"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
