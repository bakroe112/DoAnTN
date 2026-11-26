"use client"

import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useRouter, useSearchParams } from "next/navigation"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { CameraWorkspace } from "./CameraWorkspace"

export default function CameraCheckPage() {
  const auth = useCurrentUser()
  const search = useSearchParams()
  const router = useRouter()
  const group = useCareGroup(search.get("groupId"))
  const accessError = group.refreshError ? (
    <LoadError message={group.refreshError} retry={group.refresh} />
  ) : null
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
      <PageHeader
        title="Camera Check"
        description="Theo dõi camera và các dấu hiệu cần kiểm tra trong nhóm chăm sóc."
      />
      {auth.loading || group.loading ? (
        <PageLoading />
      ) : auth.error ? (
        <LoadError message={auth.error} retry={auth.refresh} />
      ) : !auth.user ? (
        <EmptyState description="Vui lòng đăng nhập để xem camera." />
      ) : group.error ? (
        <LoadError message={group.error} retry={group.refresh} />
      ) : !group.currentGroup ? (
        <NoGroups />
      ) : (
        <>
          {accessError ?? (
            <GroupSelector
              groups={group.groups}
              value={group.currentGroupId}
              onChange={(id) => {
                group.switchGroup(id)
                router.replace(
                  id
                    ? `/camera-check?groupId=${encodeURIComponent(id)}`
                    : "/camera-check",
                  { scroll: false }
                )
              }}
              showSingle
            />
          )}
          <CameraWorkspace
            key={`${auth.user.id}:${group.currentGroup.id}`}
            groupId={group.currentGroup.id}
            isOwner={group.currentGroup.owner_id === auth.user.id}
            accessError={accessError}
          />
        </>
      )}
    </main>
  )
}
