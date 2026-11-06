"use client"

import { useCallback, useEffect, useState } from "react"
import { errorMessage } from "@/lib/utils/error-message"

//  Results belong to a request key and revision, so old responses stay hidden.
export function useResource<T>(
  key: string | null,
  load: (key: string) => Promise<T>,
  fallback: string
) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{
    key: string
    revision: number
    data: T | null
    error: string | null
  } | null>(null)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    if (key === null) return
    let active = true
    load(key).then(
      (data) => {
        if (active) setResult({ key, revision, data, error: null })
      },
      (error: unknown) => {
        if (active)
          setResult({
            key,
            revision,
            data: null,
            error: errorMessage(error, fallback),
          })
      }
    )
    return () => {
      active = false
    }
  }, [key, revision, load, fallback])

  const current =
    result?.key === key && result?.revision === revision ? result : null
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: key !== null && current === null,
    refresh,
  }
}
