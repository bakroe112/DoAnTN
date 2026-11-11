"use client"

import { useEffect } from "react"
import { getServiceClient } from "@/lib/services/client"
import { useResource } from "./use-resource"
import { useCurrentUser } from "./use-current-user"
import type { CarePermissions } from "@/lib/types/health"

async function loadPermissions(key: string): Promise<CarePermissions> {
  const groupId = key.slice(key.indexOf(":") + 1)
  const { data, error } = await getServiceClient().rpc("get_care_permissions", {
    p_group_id: groupId,
  })
  if (error) throw error
  return data as CarePermissions
}

export function useCarePermissions(groupId: string | null) {
  const auth = useCurrentUser()
  const resource = useResource(
    auth.user && groupId ? `${auth.user.id}:${groupId}` : null,
    loadPermissions,
    "Không thể tải quyền chăm sóc"
  )
  const { refresh } = resource
  useEffect(() => {
    window.addEventListener("focus", refresh)
    window.addEventListener("care-permissions-changed", refresh)
    return () => {
      window.removeEventListener("focus", refresh)
      window.removeEventListener("care-permissions-changed", refresh)
    }
  }, [refresh])
  const error = auth.error ?? resource.error ?? resource.refreshError
  return {
    ...resource,
    loading: auth.loading || resource.loading,
    error,
    canEditHealth: !error && (resource.data?.can_edit_health ?? false),
    canManageMedications:
      !error && (resource.data?.can_manage_medications ?? false),
  }
}
