"use client"

import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"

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
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Xác nhận ngừng thuốc"
      description={
        <>
          Bạn có chắc chắn muốn ngừng thuốc{" "}
          {medicationName && (
            <span className="font-medium text-foreground">
              &quot;{medicationName}&quot;
            </span>
          )}{" "}
          không? Các lần uống trong tương lai sẽ dừng nhắc. Lịch sử đã ghi nhận
          được giữ lại.
        </>
      }
      confirmLabel="Ngừng thuốc"
      busyLabel="Đang lưu..."
      busy={loading}
      error={error}
      onConfirm={onConfirm}
    />
  )
}
