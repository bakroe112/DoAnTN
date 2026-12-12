"use client"

import { useCallback, useState, type ReactNode } from "react"
import { Add01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useTodos } from "@/lib/hooks/use-todos"
import { useTodoClock } from "@/lib/hooks/use-todo-clock"
import { filterTodos, todoToday } from "@/lib/todos"
import { errorMessage } from "@/lib/utils/error-message"
import { cn } from "@/lib/utils"
import type {
  Todo,
  TodoCalendarPosition,
  TodoCalendarRange,
  TodoFilter,
} from "@/lib/types/todo"
import { Button } from "@/src/components/ui/button"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
import { WorkPageHeader } from "./WorkPageHeader"
import { TodoCalendarLoader } from "./TodoCalendarLoader"
import { TodoDeleteDialog } from "./TodoDeleteDialog"
import { TodoFormDialog } from "./TodoFormDialog"
import { TodoList } from "./TodoList"
import { TodoProgress } from "./TodoProgress"
import { TodoToolbar } from "./TodoToolbar"
import { TodoViewMode } from "./TodoViewMode"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import styles from "./todo-workspace.module.css"

export function TodoWorkspace({ userId, navigation }: { userId: string; navigation: ReactNode }) {
  const now = useTodoClock()
  const today = todoToday(now)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const date = selectedDate ?? today
  const [mode, setMode] = useState<"list" | "calendar">("list")
  const [range, setRange] = useState<TodoCalendarRange | null>(null)
  const [position, setPosition] = useState<TodoCalendarPosition | null>(null)
  const [filter, setFilter] = useState<TodoFilter>("all")
  const [editor, setEditor] = useState<{
    todo: Todo | null
    date?: string
    time?: string | null
  } | null>(null)
  const [deleting, setDeleting] = useState<Todo | null>(null)
  const showErrorToast = useErrorToast()
  const todos = useTodos(
    userId,
    date,
    filter,
    today,
    mode === "calendar" ? range : null
  )
  const disabled = todos.busy || todos.loading || todos.refreshing
  const rows = todos.data
    ? filterTodos(
        filter === "overdue" ? todos.data.overdue : todos.data.daily,
        filter,
        now
      )
    : []
  const onRangeChange = useCallback((next: TodoCalendarRange) => {
    setRange((previous) =>
      previous?.start === next.start && previous.end === next.end
        ? previous
        : next
    )
  }, [])
  const onPositionChange = useCallback((next: TodoCalendarPosition) => {
    setPosition((previous) =>
      previous?.date === next.date && previous.view === next.view
        ? previous
        : next
    )
    setSelectedDate((previous) =>
      (previous ?? todoToday()) === next.date ? previous : next.date
    )
  }, [])
  function edit(todo: Todo | null) {
    todos.clearFeedback()
    setEditor({ todo })
  }
  function remove(todo: Todo) {
    todos.clearFeedback()
    setDeleting(todo)
  }
  function showToggleError(cause: unknown) {
    showErrorToast(
      "Không thể cập nhật trạng thái công việc",
      errorMessage(cause, "Vui lòng thử lại.")
    )
  }
  function toggle(todo: Todo, onError = showToggleError) {
    void todos.update(todo.id, { completed: !todo.completed }, onError)
  }

  return (
    <div className={cn("workspace max-w-7xl space-y-5", styles.workspace)}>
      <WorkPageHeader
        actions={
          <Button disabled={disabled} onClick={() => edit(null)}>
            <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
            Thêm công việc
          </Button>
        }
      />
      {navigation}
      <div id="work-panel-tasks" role="tabpanel" aria-labelledby="work-tab-tasks" className="space-y-5">
        <div className={styles.controls}>
          <TodoToolbar
            date={date}
            filter={filter}
            disabled={todos.busy}
            onDate={setSelectedDate}
            onToday={() => setSelectedDate(null)}
            onFilter={setFilter}
          />
          {!todos.loading && !todos.error && todos.data && (
            <TodoProgress todos={todos.data.daily} date={date} />
          )}
        </div>
        <TodoViewMode value={mode} disabled={todos.busy} onChange={setMode} />
        {todos.loading ? (
          <PageLoading />
        ) : todos.error ? (
          <LoadError message={todos.error} retry={todos.refresh} />
        ) : (
          todos.data && (
            <>
              {todos.refreshError && (
                <LoadError message={todos.refreshError} retry={todos.refresh} />
              )}
              <FeedbackMessage variant="success">{todos.message}</FeedbackMessage>
              {mode === "list" && (
                <TodoList
                  rows={rows}
                  filter={filter}
                  now={now}
                  disabled={disabled}
                  refreshing={todos.refreshing}
                  onRefresh={todos.refresh}
                  onToggle={toggle}
                  onEdit={edit}
                  onDelete={remove}
                />
              )}
            </>
          )
        )}
        {mode === "calendar" && (
          <TodoCalendarLoader
            todos={todos.data?.calendar ?? []}
            date={date}
            filter={filter}
            now={now}
            disabled={disabled}
            loading={todos.loading || todos.refreshing}
            position={position}
            onPositionChange={onPositionChange}
            onRangeChange={onRangeChange}
            onRefresh={todos.refresh}
            onToggle={toggle}
            onEdit={edit}
            onDelete={remove}
            onCreate={(day, time) => {
              todos.clearFeedback()
              setSelectedDate(day)
              setEditor({ todo: null, date: day, time })
            }}
          />
        )}
        {editor && (
          <TodoFormDialog
            todo={editor.todo}
            date={editor.date ?? date}
            dueTime={editor.time}
            busy={todos.busy}
            error={todos.mutationError}
            onClose={() => setEditor(null)}
            onSave={(draft) =>
              editor.todo
                ? todos.update(editor.todo.id, draft)
                : todos.create(draft)
            }
          />
        )}
        {deleting && (
          <TodoDeleteDialog
            todo={deleting}
            busy={todos.busy}
            error={todos.mutationError}
            onClose={() => setDeleting(null)}
            onDelete={todos.remove}
          />
        )}
      </div>
    </div>
  )
}
