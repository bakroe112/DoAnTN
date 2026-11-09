"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { AlertCircleIcon } from "@hugeicons/core-free-icons"

interface DeleteConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  loading: boolean
  medicationName?: string
  error?: string | null
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
  medicationName,
  error,
}: DeleteConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="rounded-full bg-destructive/10 p-2">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                className="h-5 w-5 text-destructive"
              />
            </div>
            <DialogTitle>Xác nhận ngừng thuốc</DialogTitle>
          </div>
          <DialogDescription>
            Bạn có chắc chắn muốn ngừng thuốc{" "}
            {medicationName && (
              <span className="font-medium text-foreground">
                &quot;{medicationName}&quot;
              </span>
            )}{" "}
            không? Các lần uống trong tương lai sẽ dừng nhắc. Lịch sử đã ghi
            nhận được giữ lại.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Đang lưu..." : "Ngừng thuốc"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
