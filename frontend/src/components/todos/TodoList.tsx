import type { Todo, TodoFilter } from "@/lib/types/todo"
import { Button } from "@/src/components/ui/button"
import { EmptyState } from "@/src/components/ui/resource-state"
import { TodoItem } from "./TodoItem"

export function TodoList({
  rows,
  filter,
  now,
  disabled,
  refreshing,
  onRefresh,
  onToggle,
  onEdit,
  onDelete,
}: {
  rows: Todo[]
  filter: TodoFilter
  now: number
  disabled: boolean
  refreshing: boolean
  onRefresh: () => void
  onToggle: (todo: Todo) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
}) {
  return (
    <section
      aria-label="Danh sách công việc"
      aria-busy={refreshing}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">
          {filter === "overdue" ? "Công việc quá hạn" : "Công việc trong ngày"}{" "}
          ({rows.length})
        </h2>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={onRefresh}
        >
          {refreshing ? "Đang tải..." : "Tải lại"}
        </Button>
      </div>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              now={now}
              disabled={disabled}
              onToggle={() => onToggle(todo)}
              onEdit={() => onEdit(todo)}
              onDelete={() => onDelete(todo)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          className="rounded-xl border border-dashed border-border p-6"
          description={
            filter === "overdue"
              ? "Không có công việc quá hạn."
              : filter === "all"
                ? "Chưa có công việc. Thêm việc đầu tiên cho ngày này."
                : "Không có công việc phù hợp bộ lọc."
          }
        />
      )}
    </section>
  )
}
