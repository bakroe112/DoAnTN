"use client"

import { AlertCircleIcon } from "@hugeicons/core-free-icons"
import { usePathname } from "next/navigation"
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react"
import { NotificationToast } from "./NotificationToast"

type ErrorToast = { id: number; title: string; message: string }
type ErrorToastState = {
  pathname: string
  visit: number
  toasts: ErrorToast[]
  nextId: number
}

const ErrorToastDispatch = createContext<
  (title: string, message: string) => void
>(() => {})
const ErrorToastList = createContext<{
  toasts: ErrorToast[]
  dismiss: (id: number) => void
}>({ toasts: [], dismiss: () => {} })

export function ErrorToastProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [state, setState] = useState<ErrorToastState>({
    pathname,
    visit: 0,
    toasts: [],
    nextId: 0,
  })
  const { visit } = state
  const show = useCallback(
    (title: string, message: string) => {
      setState((current) => {
        if (
          current.visit !== visit ||
          current.toasts.some(
            (toast) => toast.title === title && toast.message === message
          )
        )
          return current

        return {
          ...current,
          toasts: [
            { id: current.nextId, title, message },
            ...current.toasts,
          ].slice(0, 3),
          nextId: current.nextId + 1,
        }
      })
    },
    [visit]
  )
  const dismiss = useCallback((id: number) => {
    setState((current) => ({
      ...current,
      toasts: current.toasts.filter((toast) => toast.id !== id),
    }))
  }, [])

  if (state.pathname !== pathname)
    setState({ ...state, pathname, visit: visit + 1, toasts: [] })

  return (
    <ErrorToastDispatch.Provider value={show}>
      <ErrorToastList.Provider value={{ toasts: state.toasts, dismiss }}>
        {children}
      </ErrorToastList.Provider>
    </ErrorToastDispatch.Provider>
  )
}

export function useErrorToast() {
  return useContext(ErrorToastDispatch)
}

export function ErrorToasts() {
  const { toasts, dismiss } = useContext(ErrorToastList)
  return toasts.map(({ id, title, message }) => (
    <NotificationToast
      key={id}
      title={title}
      description={message}
      severity="danger"
      icon={AlertCircleIcon}
      dismissLabel={`Đóng thông báo: ${title}`}
      onDismiss={() => dismiss(id)}
    />
  ))
}
