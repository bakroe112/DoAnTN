import { useId } from "react"
import { isTodoOverdue } from "@/lib/todos"
import { todoPriorities, type Todo } from "@/lib/types/todo"
import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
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
  return (
    <li className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-card p-4">
      <Checkbox
        id={id}
        checked={todo.completed}
        disabled={disabled}
        className="mt-1 size-5"
        aria-label={`${todo.completed ? "Đánh dấu chưa xong" : "Hoàn thành"}: ${todo.title}`}
        onCheckedChange={onToggle}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <label
          htmlFor={id}
          className={cn(
            "block cursor-pointer font-medium break-words",
            todo.completed && "text-muted-foreground line-through"
          )}
        >
          {todo.title}
        </label>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={todo.priority === "high" ? "warning" : "secondary"}>
            {todoPriorities[todo.priority]}
          </Badge>
          <span>
            Hạn {todo.scheduled_date.split("-").reverse().join("/")}
            {todo.due_time
              ? ` lúc ${todo.due_time.slice(0, 5)}`
              : " (cuối ngày)"}
          </span>
          {todo.completed ? (
            <Badge variant="success">Đã xong</Badge>
          ) : (
            isTodoOverdue(todo, now) && (
              <Badge variant="destructive">Quá hạn</Badge>
            )
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          aria-label={`Sửa: ${todo.title}`}
          onClick={onEdit}
        >
          Sửa
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled}
          aria-label={`Xóa: ${todo.title}`}
          onClick={onDelete}
        >
          Xóa
        </Button>
      </div>
    </li>
  )
}
