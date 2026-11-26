import { useState } from "react"
import type { Todo } from "@/lib/types/todo"
import { errorMessage } from "@/lib/utils/error-message"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { TodoItem } from "./TodoItem"

export function TodoCalendarDetail({
  todo,
  now,
  busy,
  onClose,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: Todo
  now: number
  busy: boolean
  onClose: () => void
  onToggle: (onError: (cause: unknown) => void) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const [error, setError] = useState<string | null>(null)

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chi tiết công việc</DialogTitle>
          <DialogDescription>
            Đánh dấu, sửa hoặc xóa công việc cá nhân. Giờ UTC+7.
          </DialogDescription>
        </DialogHeader>
        <ul>
          <TodoItem
            todo={todo}
            now={now}
            disabled={busy}
            onToggle={() => {
              setError(null)
              onToggle((cause) => {
                setError(errorMessage(cause, "Không thể cập nhật trạng thái công việc. Vui lòng thử lại."))
              })
            }}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </ul>
        <FeedbackMessage>{error}</FeedbackMessage>
      </DialogContent>
    </Dialog>
  )
}
