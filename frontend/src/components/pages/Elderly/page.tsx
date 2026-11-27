"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useElderlyDetail } from "@/lib/hooks/use-elderly"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { ElderlyWorkspace } from "@/src/components/elderly/ElderlyWorkspace"
import { ElderlyDetailDialog } from "@/src/components/elderly/ElderlyDetailDialog"
import { ElderlyDetailPage } from "@/src/components/elderly/ElderlyDetailPage"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { ButtonLink } from "@/src/components/ui/button-link"
import { PageHeader } from "@/src/components/ui/page-header"

export default function ElderlyContainerPage() {
  const group = useCareGroup()
  const auth = useCurrentUser()
  const router = useRouter()
  const params = useSearchParams()
  const selectedId = params.get("id")
  const detail = useElderlyDetail(selectedId)
  const detailGroupId = detail.data?.care_group_id
  const accessibleGroup = group.groups.some((item) => item.id === detailGroupId)
  const { switchGroup } = group

  useEffect(() => {
    if (detailGroupId && accessibleGroup) switchGroup(detailGroupId)
  }, [detailGroupId, accessibleGroup, switchGroup])

  function closeDetail() {
    const next = new URLSearchParams(params.toString())
    next.delete("id")
    router.replace(`/elderly${next.size ? `?${next}` : ""}`, { scroll: false })
  }

  if (selectedId)
    return (
      <ElderlyDetailPage
        key={selectedId}
        id={selectedId}
        canManage={
          !auth.error &&
          !group.error &&
          !group.refreshError &&
          group.groups.some(
            (item) =>
              item.id === detailGroupId && item.owner_id === auth.user?.id
          )
        }
      />
    )

  return (
    <div className="workspace space-y-6">
      <PageHeader title="Người cao tuổi" />
      {auth.error && <LoadError message={auth.error} retry={auth.refresh} />}
      {group.loading ? (
        <PageLoading />
      ) : group.error ? (
        <LoadError message={group.error} retry={group.refresh} />
      ) : !group.currentGroup ? (
        <NoGroups />
      ) : (
        <>
          <GroupSelector
            groups={group.groups}
            value={group.currentGroupId}
            onChange={(id) => {
              closeDetail()
              switchGroup(id)
            }}
          />
          <p className="text-sm text-muted-foreground">
            Nhóm: {group.currentGroup.name}
          </p>
          <ElderlyWorkspace
            key={group.currentGroup.id}
            groupId={group.currentGroup.id}
            canManage={auth.user?.id === group.currentGroup.owner_id}
            onChanged={detail.refresh}
          />
        </>
      )}
      <ElderlyDetailDialog
        open={selectedId !== null}
        profile={
          group.loading || group.error || !accessibleGroup ? null : detail.data
        }
        loading={detail.loading || group.loading}
        error={detail.error || group.error}
        retry={() => {
          detail.refresh()
          group.refresh()
        }}
        onClose={closeDetail}
      />
      <ButtonLink href="/care-group" variant="outline">
        Quản lý nhóm
      </ButtonLink>
    </div>
  )
}
