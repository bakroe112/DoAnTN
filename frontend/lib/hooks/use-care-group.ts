"use client"

import { useCallback, useEffect, useState } from "react"
import { getMyCareGroups } from "@/lib/services/care-group"
import { useCurrentUser } from "./use-current-user"
import { useResource } from "./use-resource"

const STORAGE_KEY = "eldercare:currentGroupId"

function savedGroup() {
  try {
    return typeof window === "undefined"
      ? null
      : localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function useCareGroup(preferredId?: string | null) {
  const auth = useCurrentUser()
  const resource = useResource(
    auth.user?.id ?? null,
    getMyCareGroups,
    "Không thể tải nhóm chăm sóc"
  )
  const { refresh } = resource
  const [selectedId, setSelectedId] = useState<string | null>(savedGroup)
  const groups = resource.data ?? []
  const currentGroup =
    groups.find((group) => group.id === preferredId) ??
    groups.find((group) => group.id === selectedId) ??
    groups[0] ??
    null
  const currentGroupId = currentGroup?.id ?? null

  const switchGroup = useCallback((id: string | null) => {
    setSelectedId(id)
    try {
      if (id) localStorage.setItem(STORAGE_KEY, id)
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      //  Storage is optional.
    }
  }, [])

  useEffect(() => {
    //  Recheck membership in the background when returning to a tab.
    window.addEventListener("focus", refresh)
    return () => window.removeEventListener("focus", refresh)
  }, [refresh])

  return {
    ...resource,
    loading: auth.loading || resource.loading,
    error: auth.error ?? resource.error,
    groups,
    currentGroup,
    currentGroupId,
    switchGroup,
  }
}
