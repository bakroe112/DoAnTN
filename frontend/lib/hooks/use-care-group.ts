"use client"

import { useCallback, useEffect, useState } from "react"
import { getMyCareGroups } from "@/lib/services/care-group"
import { createClient } from "@/lib/supabase/browser"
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
  const resource = useResource(
    "groups",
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
    //  Recheck membership when returning to a tab or changing accounts.
    window.addEventListener("focus", refresh)
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event !== "INITIAL_SESSION" && event !== "TOKEN_REFRESHED") refresh()
    })
    return () => {
      window.removeEventListener("focus", refresh)
      data.subscription.unsubscribe()
    }
  }, [refresh])

  return { ...resource, groups, currentGroup, currentGroupId, switchGroup }
}
