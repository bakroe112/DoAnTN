"use client"

import { useCallback } from "react"
import { ReportAccessError } from "../dashboard/errors"
import { useResource } from "./use-resource"

export function useDashboardGroupResource<T>(
  key: string | null,
  load: (key: string) => Promise<T>,
  fallback: string,
  recheckAccess: () => void
) {
  const checkedLoad = useCallback(
    async (value: string) => {
      try {
        return await load(value)
      } catch (cause) {
        if (cause instanceof ReportAccessError) recheckAccess()
        throw cause
      }
    },
    [load, recheckAccess]
  )
  return useResource(key, checkedLoad, fallback)
}
