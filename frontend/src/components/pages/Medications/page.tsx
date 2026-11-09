"use client"

import { useEffect, useState } from "react"
import { GroupSelector } from "@/src/components/care-group/GroupState"
import { EmptyState, LoadError } from "@/src/components/ui/resource-state"
import { useRouter, useSearchParams } from "next/navigation"
import { reminderUrl } from "@/lib/notifications/reminder-window"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { createClient } from "@/lib/supabase/browser"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationGroup } from "@/src/components/medications/MedicationGroup"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { PageHeader } from "@/src/components/ui/page-header"

export default function MedicationsPage() {
  const router = useRouter()
  const search = useSearchParams()
  const {
    groups,
    currentGroup,
    currentGroupId,
    switchGroup,
    loading,
    error,
    refresh,
  } = useCareGroup(search.get("groupId"))
  const permissions = useCarePermissions(currentGroupId)
  const [userId, setUserId] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (active) setUserId(data.user?.id ?? null)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-4 border-b border-border bg-background px-6 py-4">
        <PageHeader
          title="Quản lý thuốc"
          description="Theo dõi thuốc và lịch sử uống thuốc theo từng người cao tuổi"
          titleClassName="text-page-title"
        />
        <GroupSelector
          groups={groups}
          value={currentGroupId}
          showSingle
          onChange={(id) => {
            switchGroup(id)
            router.replace(reminderUrl(id))
          }}
        />
      </div>
      {permissions.error && (
        <div className="px-6 pt-4">
          <LoadError message={permissions.error} retry={permissions.refresh} />
        </div>
      )}
      {loading ? (
        <Skeleton className="m-6 h-48" />
      ) : error ? (
        <LoadError
          className="m-6"
          message="Không thể tải nhóm chăm sóc."
          retry={refresh}
        />
      ) : currentGroup ? (
        <MedicationGroup
          key={currentGroup.id}
          groupId={currentGroup.id}
          preferredElderlyId={search.get("elderlyId")}
          onSelectElderly={(id) =>
            router.replace(reminderUrl(currentGroup.id, id))
          }
          canManage={!!userId && permissions.canManageMedications}
        />
      ) : (
        <EmptyState
          className="p-6"
          description="Bạn chưa có nhóm chăm sóc. Hãy tạo hoặc tham gia nhóm để quản lý thuốc."
        />
      )}
    </div>
  )
}
