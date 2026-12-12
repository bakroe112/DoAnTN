import type { Todo } from "@/lib/types/todo"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"

export function TodoDeleteDialog({
  todo,
  busy,
  error,
  onClose,
  onDelete,
}: {
  todo: Todo
  busy: boolean
  error: string | null
  onClose: () => void
  onDelete: (id: string) => Promise<boolean>
}) {
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
      title="Xóa công việc?"
      description={<>Bạn muốn xóa “{todo.title}”?</>}
      confirmLabel="Xóa công việc"
      busy={busy}
      error={error}
      onConfirm={() => {
        void onDelete(todo.id).then((saved) => {
          if (saved) onClose()
        })
      }}
    />
  )
}
