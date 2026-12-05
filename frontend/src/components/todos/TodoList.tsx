import { RefreshIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { Todo, TodoFilter } from "@/lib/types/todo"
import { EmptyState } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"
import { TodoItem } from "./TodoItem"
import styles from "./todo-workspace.module.css"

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
      <PageHeader
        as="h2"
        className="border-b pb-3"
        title={`${filter === "overdue" ? "Công việc quá hạn" : "Công việc trong ngày"} (${rows.length})`}
        titleClassName="text-brand-ink"
        actions={
          <IconButton
            variant="outline"
            disabled={disabled}
            onClick={onRefresh}
            busyLabel={refreshing ? "Đang tải công việc..." : undefined}
            icon={RefreshIcon}
            label="Làm mới công việc"
          />
        }
      />
      {rows.length ? (
        <ul className={styles.taskGrid}>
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
          className="border border-border bg-card p-6"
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
