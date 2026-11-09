"use client"

import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { useRef, useState } from "react"
import { deleteCareGroup } from "@/lib/services/care-group"
import type { CareGroup } from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"

interface DeleteGroupDialogProps {
  group: CareGroup
  onDeleted: () => void
}

export function DeleteGroupDialog({
  group,
  onDeleted,
}: DeleteGroupDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = useRef(false)

  function handleOpenChange(nextOpen: boolean) {
    if (pending.current) return
    setError(null)
    setOpen(nextOpen)
  }

  async function handleDelete() {
    if (pending.current) return
    pending.current = true
    setLoading(true)
    setError(null)
    try {
      await deleteCareGroup(group.id)
      setOpen(false)
      onDeleted()
    } catch (err) {
      setError(errorMessage(err, "Không thể xóa nhóm chăm sóc"))
    } finally {
      pending.current = false
      setLoading(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Xác nhận xóa nhóm chăm sóc"
      description={
        <>
          Bạn có chắc chắn muốn xóa nhóm &quot;{group.name}&quot;? Toàn bộ thành
          viên, lời mời, hồ sơ người cao tuổi và dữ liệu chăm sóc liên quan
          trong nhóm sẽ bị xóa. Hành động này không thể hoàn tác.
        </>
      }
      confirmLabel="Xóa nhóm"
      busyLabel="Đang xóa..."
      busy={loading}
      error={error}
      onConfirm={() => void handleDelete()}
      trigger={
        <Button variant="destructive-outline" size="sm">
          Xóa nhóm
        </Button>
      }
    />
  )
}
