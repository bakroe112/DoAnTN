"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { errorMessage } from "@/lib/utils/error-message"

//  Keep same-key content mounted during refresh; never reuse another key's data.
export function useResource<T>(
  key: string | null,
  load: (key: string) => Promise<T>,
  fallback: string
) {
  const [revision, setRevision] = useState(0)
  const request = useRef(0)
  const [result, setResult] = useState<{
    key: string
    revision: number
    data: T | null
    error: string | null
    resolved: boolean
  } | null>(null)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])
  const replace = useCallback(
    (data: T) => {
      request.current += 1
      if (key !== null)
        setResult({ key, revision, data, error: null, resolved: true })
    },
    [key, revision]
  )

  useEffect(() => {
    if (key === null) return
    const requestId = ++request.current
    let active = true
    load(key).then(
      (data) => {
        if (active && requestId === request.current)
          setResult({ key, revision, data, error: null, resolved: true })
      },
      (error: unknown) => {
        if (active && requestId === request.current)
          setResult((previous) => ({
            key,
            revision,
            data: previous?.key === key ? previous.data : null,
            error: errorMessage(error, fallback),
            resolved: previous?.key === key && previous.resolved,
          }))
      }
    )
    return () => {
      active = false
    }
  }, [key, revision, load, fallback])

  const current = result?.key === key ? result : null
  const pending = key !== null && current?.revision !== revision
  const error = current?.error ?? null
  return {
    data: current?.data ?? null,
    lastResolved: result?.resolved ? { key: result.key, data: result.data } : null,
    error: current?.resolved ? null : error,
    refreshError: current?.resolved ? error : null,
    loading: pending && !current?.resolved,
    refreshing: pending,
    refresh,
    replace,
  }
}
