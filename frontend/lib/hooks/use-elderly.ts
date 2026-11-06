"use client"

import { getElderlyByGroup, getElderlyById } from "@/lib/services/care-group"
import { useResource } from "./use-resource"

export function useElderlyByGroup(groupId: string | null) {
  const resource = useResource(
    groupId,
    getElderlyByGroup,
    "Không thể tải người cao tuổi"
  )
  return { ...resource, profiles: resource.data ?? [] }
}

async function loadDetail(id: string) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null
  return getElderlyById(id)
}

export function useElderlyDetail(id: string | null) {
  return useResource(id, loadDetail, "Không thể tải chi tiết người cao tuổi")
}
