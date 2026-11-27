import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useId } from "react"
import { getTodoStatus } from "@/lib/todos"
import { todoPriorities, todoStatusLabels, type Todo } from "@/lib/types/todo"
import { Badge } from "@/src/components/ui/badge"
import { Checkbox } from "@/src/components/ui/checkbox"
import { cn } from "@/lib/utils"

export function TodoItem({
  todo,
  now,
  disabled,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: Todo
  now: number
  disabled: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const id = useId()
  const status = getTodoStatus(todo, now)
  const statusId = `${id}-status`
  const toggleLabel = todo.completed
    ? "Đánh dấu chưa xong"
    : status === "overdue"
      ? "Đánh dấu trễ hạn"
      : "Hoàn thành"
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 sm:p-4">
      <Checkbox
        id={id}
        checked={todo.completed}
        disabled={disabled}
        className="mt-1 size-5"
        aria-label={`${toggleLabel}: ${todo.title}`}
        aria-describedby={status === "pending" ? undefined : statusId}
        onCheckedChange={onToggle}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <label
          htmlFor={id}
          className={cn(
            "block cursor-pointer font-semibold wrap-anywhere",
            todo.completed && "text-muted-foreground line-through"
          )}
        >
          {todo.title}
        </label>
        <div className="flex flex-wrap items-center gap-2 text-meta text-muted-foreground tabular-nums">
          <Badge variant={todo.priority === "high" ? "warning" : "secondary"}>
            {todoPriorities[todo.priority]}
          </Badge>
          <span>
            Hạn {todo.scheduled_date.split("-").reverse().join("/")}
            {todo.due_time
              ? ` lúc ${todo.due_time.slice(0, 5)}`
              : " (cuối ngày)"}
          </span>
          {status !== "pending" && (
            <Badge
              id={statusId}
              variant={status === "completed" ? "success" : "destructive"}
            >
              {todoStatusLabels[status]}
            </Badge>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <IconButton
          type="button"
          size="icon-sm"
          variant="outline"
          disabled={disabled}
          onClick={onEdit}
          icon={PencilEdit02Icon}
          label={`Sửa công việc ${todo.title}`}
        />
        <IconButton
          type="button"
          size="icon-sm"
          variant="ghost"
          disabled={disabled}
          onClick={onDelete}
          icon={Delete02Icon}
          label={`Xóa công việc ${todo.title}`}
        />
      </div>
    </li>
  )
}
