import {
  Calendar03Icon,
  Delete02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconButton } from "@/src/components/ui/icon-button"
import { useId } from "react"
import { getTodoStatus } from "@/lib/todos"
import { todoPriorities, todoStatusLabels, type Todo } from "@/lib/types/todo"
import { Badge } from "@/src/components/ui/badge"
import { Checkbox } from "@/src/components/ui/checkbox"
import { cn } from "@/lib/utils"
import styles from "./todo-workspace.module.css"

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
    <li className={styles.task}>
      <div className={styles.panelTitle}>
        <Checkbox
          id={id}
          checked={todo.completed}
          disabled={disabled}
          className="mt-0.5"
          aria-label={`${toggleLabel}: ${todo.title}`}
          aria-describedby={statusId}
          onCheckedChange={onToggle}
        />
        <h3 className="min-w-0 text-foreground">
          <label
            htmlFor={id}
            className={cn(
              "block wrap-anywhere",
              !disabled && "cursor-pointer",
              todo.completed && "text-muted-foreground line-through"
            )}
          >
            {todo.title}
          </label>
        </h3>
      </div>
      <div className={cn("space-y-3", styles.panelBody)}>
        <p className="text-meta flex items-start gap-2 text-muted-foreground tabular-nums">
          <HugeiconsIcon
            icon={Calendar03Icon}
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <span>
            Hạn {todo.scheduled_date.split("-").reverse().join("/")}
            {todo.due_time
              ? ` lúc ${todo.due_time.slice(0, 5)}`
              : " (cuối ngày)"}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            id={statusId}
            variant={
              status === "pending"
                ? "pending"
                : status === "completed"
                  ? "success"
                  : "destructive"
            }
          >
            {todoStatusLabels[status]}
          </Badge>
          <Badge variant={todo.priority === "high" ? "warning" : "outline"}>
            Ưu tiên {todoPriorities[todo.priority].toLocaleLowerCase("vi")}
          </Badge>
        </div>
      </div>
      <div className="mx-4 mt-auto flex gap-2 border-t py-3">
        <IconButton
          type="button"
          size="icon-sm"
          variant="primary-outline"
          disabled={disabled}
          onClick={onEdit}
          icon={PencilEdit02Icon}
          label={`Sửa công việc ${todo.title}`}
        />
        <IconButton
          type="button"
          size="icon-sm"
          variant="destructive-outline"
          disabled={disabled}
          onClick={onDelete}
          icon={Delete02Icon}
          label={`Xóa công việc ${todo.title}`}
        />
      </div>
    </li>
  )
}
