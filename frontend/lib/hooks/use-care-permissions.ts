"use client"

import { useEffect } from "react"
import { getServiceClient } from "@/lib/services/client"
import { useResource } from "./use-resource"
import type { CarePermissions } from "@/lib/types/health"

async function loadPermissions(groupId: string): Promise<CarePermissions> {
  const { data, error } = await getServiceClient().rpc("get_care_permissions", {
    p_group_id: groupId,
  })
  if (error) throw error
  return data as CarePermissions
}

export function useCarePermissions(groupId: string | null) {
  const resource = useResource(
    groupId,
    loadPermissions,
    "Không thể tải quyền chăm sóc"
  )
  const { refresh } = resource
  useEffect(() => {
    window.addEventListener("focus", refresh)
    window.addEventListener("care-permissions-changed", refresh)
    const { data } = getServiceClient().auth.onAuthStateChange((event) => {
      if (event !== "INITIAL_SESSION" && event !== "TOKEN_REFRESHED") refresh()
    })
    return () => {
      window.removeEventListener("focus", refresh)
      window.removeEventListener("care-permissions-changed", refresh)
      data.subscription.unsubscribe()
    }
  }, [refresh])
  return {
    ...resource,
    canEditHealth: resource.data?.can_edit_health ?? false,
    canManageMedications: resource.data?.can_manage_medications ?? false,
  }
}
