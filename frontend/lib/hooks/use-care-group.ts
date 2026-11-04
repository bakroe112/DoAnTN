"use client"

//  Hook quan ly care group context - group hien tai dang chon

import { useEffect, useState, useCallback } from "react"
import type { CareGroup } from "@/lib/types/care-group"
import { getMyCareGroups } from "@/lib/services/care-group"

const STORAGE_KEY = "eldercare:currentGroupId"

export function useCareGroup() {
  const [groups, setGroups] = useState<CareGroup[]>([])
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadGroups() {
      try {
        const data = await getMyCareGroups()
        setGroups(data)

        //  Restore tu localStorage hoac dung group dau tien
        if (typeof window !== "undefined") {
          const saved = localStorage.getItem(STORAGE_KEY)
          if (saved && data.some((g) => g.id === saved)) {
            setCurrentGroupId(saved)
          } else if (data.length > 0) {
            setCurrentGroupId(data[0].id)
            localStorage.setItem(STORAGE_KEY, data[0].id)
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Khong the tai care group")
      } finally {
        setLoading(false)
      }
    }

    loadGroups()
  }, [])

  const switchGroup = useCallback((id: string) => {
    setCurrentGroupId(id)
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, id)
    }
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyCareGroups()
      setGroups(data)
      if (currentGroupId && !data.some((g) => g.id === currentGroupId)) {
        setCurrentGroupId(data[0]?.id ?? null)
      } else if (!currentGroupId && data.length > 0) {
        setCurrentGroupId(data[0].id)
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_KEY, data[0].id)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Khong the tai care group")
    } finally {
      setLoading(false)
    }
  }, [currentGroupId])

  const currentGroup = groups.find((g) => g.id === currentGroupId) ?? null

  return {
    groups,
    currentGroup,
    currentGroupId,
    switchGroup,
    loading,
    error,
    refresh,
  }
}
