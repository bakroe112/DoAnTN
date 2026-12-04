"use client"

import { GroupSelector } from "@/src/components/care-group/GroupState"
import { EmptyState, LoadError } from "@/src/components/ui/resource-state"
import { useRouter, useSearchParams } from "next/navigation"
import { reminderUrl } from "@/lib/notifications/reminder-window"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationGroup } from "@/src/components/medications/MedicationGroup"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { PageHeader } from "@/src/components/ui/page-header"
import { Card } from "@/src/components/ui/card"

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
  const { user } = useCurrentUser()
  const groupSelector = groups.length > 0 && (
    <GroupSelector
      groups={groups}
      value={currentGroupId}
      showSingle
      className="grid gap-2 [&>select]:w-full"
      onChange={(id) => {
        switchGroup(id)
        router.replace(reminderUrl(id))
      }}
    />
  )

  return (
    <div className="medications-page workspace space-y-5">
      <PageHeader
        className="border-b pb-4"
        title="Quản lý thuốc"
        description="Theo dõi thuốc và lịch sử uống thuốc theo từng người cao tuổi"
      />
      {(loading || error || !currentGroup) && groupSelector && (
        <Card className="p-4 sm:max-w-md">{groupSelector}</Card>
      )}
      {permissions.error && (
        <LoadError message={permissions.error} retry={permissions.refresh} />
      )}
      {loading ? (
        <Skeleton className="h-48" />
      ) : error ? (
        <LoadError
          message="Không thể tải nhóm chăm sóc."
          retry={refresh}
        />
      ) : currentGroup ? (
        <MedicationGroup
          key={currentGroup.id}
          groupId={currentGroup.id}
          groupSelector={groupSelector}
          preferredElderlyId={search.get("elderlyId")}
          onSelectElderly={(id) =>
            router.replace(reminderUrl(currentGroup.id, id))
          }
          canManage={!!user && permissions.canManageMedications}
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
