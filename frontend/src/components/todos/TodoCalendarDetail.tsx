import type { Todo } from "@/lib/types/todo"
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
  error,
  onClose,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: Todo
  now: number
  busy: boolean
  error: string | null
  onClose: () => void
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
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
            Đánh dấu hoàn thành, sửa hoặc xóa công việc cá nhân. Giờ UTC+7.
          </DialogDescription>
        </DialogHeader>
        <ul>
          <TodoItem
            todo={todo}
            now={now}
            disabled={busy}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </ul>
        <FeedbackMessage>{error}</FeedbackMessage>
      </DialogContent>
    </Dialog>
  )
}
