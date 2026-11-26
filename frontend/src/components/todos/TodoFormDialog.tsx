"use client"

import { useState, type SubmitEvent } from "react"
import {
  todoPriorities,
  type Todo,
  type TodoDraft,
  type TodoPriority,
} from "@/lib/types/todo"
import { validateTodoDraft } from "@/lib/todos"
import { errorMessage } from "@/lib/utils/error-message"
import {
  PersistentDialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { DialogActions } from "@/src/components/ui/form-actions"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"

export function TodoFormDialog({
  todo,
  date,
  dueTime = null,
  busy,
  error,
  onClose,
  onSave,
}: {
  todo: Todo | null
  date: string
  dueTime?: string | null
  busy: boolean
  error: string | null
  onClose: () => void
  onSave: (draft: TodoDraft) => Promise<boolean>
}) {
  const [draft, setDraft] = useState<TodoDraft>(() => ({
    title: todo?.title ?? "",
    scheduled_date: todo?.scheduled_date ?? date,
    due_time: todo ? (todo.due_time?.slice(0, 5) ?? null) : dueTime,
    priority: todo?.priority ?? "normal",
  }))
  const [validation, setValidation] = useState<string | null>(null)
  const change = (patch: Partial<TodoDraft>) => {
    setDraft((value) => ({ ...value, ...patch }))
    setValidation(null)
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    try {
      const payload = validateTodoDraft(draft)
      if (await onSave(payload)) onClose()
    } catch (cause) {
      setValidation(errorMessage(cause, "Thông tin công việc không hợp lệ"))
    }
  }

  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{todo ? "Sửa công việc" : "Thêm công việc"}</DialogTitle>
          <DialogDescription>
            Ngày thực hiện cũng là ngày đến hạn. Giờ được tính theo UTC+7.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <FormField label="Tên công việc">
              <Input
                autoFocus
                required
                maxLength={200}
                value={draft.title}
                onChange={(event) => change({ title: event.target.value })}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Ngày thực hiện">
                <Input
                  type="date"
                  required
                  min="0001-01-01"
                  max="9999-12-31"
                  value={draft.scheduled_date}
                  onChange={(event) =>
                    change({ scheduled_date: event.target.value })
                  }
                />
              </FormField>
              <FormField label="Giờ đến hạn (tùy chọn)">
                <Input
                  type="time"
                  value={draft.due_time ?? ""}
                  onChange={(event) =>
                    change({ due_time: event.target.value || null })
                  }
                />
              </FormField>
            </div>
            <FormField label="Mức ưu tiên">
              <NativeSelect
                value={draft.priority}
                onChange={(event) =>
                  change({ priority: event.target.value as TodoPriority })
                }
              >
                {(Object.keys(todoPriorities) as TodoPriority[]).map(
                  (value) => (
                    <option key={value} value={value}>
                      {todoPriorities[value]}
                    </option>
                  )
                )}
              </NativeSelect>
            </FormField>
          </fieldset>
          <FeedbackMessage>{validation || error}</FeedbackMessage>
          <DialogActions
            busy={busy}
            confirmLabel="Lưu công việc"
            onCancel={onClose}
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
