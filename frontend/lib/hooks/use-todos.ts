"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  createTodo,
  deleteTodo,
  getTodoView,
  updateTodo,
} from "../services/todos"
import type {
  TodoCalendarRange,
  TodoDraft,
  TodoFilter,
  TodoUpdate,
} from "../types/todo"
import { errorMessage } from "../utils/error-message"
import { useResource } from "./use-resource"

export function useTodos(
  userId: string,
  date: string,
  filter: TodoFilter,
  today: string,
  range: TodoCalendarRange | null = null
) {
  const key = JSON.stringify([
    userId,
    date,
    filter === "overdue",
    today,
    ...(range ? [range] : []),
  ])
  const resource = useResource(key, getTodoView, "Không thể tải công việc")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const locked = useRef(false)
  const { refresh } = resource

  useEffect(() => {
    function resume() {
      if (document.visibilityState === "visible") refresh()
    }
    window.addEventListener("focus", resume)
    document.addEventListener("visibilitychange", resume)
    return () => {
      window.removeEventListener("focus", resume)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [refresh])

  const mutate = useCallback(
    async (
      action: () => Promise<unknown>,
      success: string,
      onError: (cause: unknown) => void = (cause) =>
        setError(
          errorMessage(cause, "Không thể lưu công việc. Vui lòng thử lại.")
        )
    ) => {
      if (locked.current) return false
      locked.current = true
      setBusy(true)
      setError(null)
      setMessage(null)
      try {
        await action()
        refresh()
        setMessage(success)
        return true
      } catch (cause) {
        onError(cause)
        return false
      } finally {
        locked.current = false
        setBusy(false)
      }
    },
    [refresh]
  )

  return {
    ...resource,
    busy,
    mutationError: error,
    message,
    clearFeedback: () => {
      setError(null)
      setMessage(null)
    },
    create: (draft: TodoDraft) =>
      mutate(() => createTodo(userId, draft), "Đã thêm công việc"),
    update: (
      id: string,
      patch: TodoUpdate,
      onError?: (cause: unknown) => void
    ) =>
      mutate(
        () => updateTodo(userId, id, patch),
        "Đã cập nhật công việc",
        onError
      ),
    remove: (id: string) =>
      mutate(() => deleteTodo(userId, id), "Đã xóa công việc"),
  }
}
