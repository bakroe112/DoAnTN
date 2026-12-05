"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useAccountAccess } from "@/lib/hooks/use-account-access"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useElderlyByGroup, useElderlyDetail } from "@/lib/hooks/use-elderly"
import { createElderly } from "@/lib/services/care-group"
import { UserFacingError } from "@/lib/utils/error-message"
import { GroupSelector, NoGroups } from "@/src/components/care-group/GroupState"
import { ElderlyDetailPage } from "@/src/components/elderly/ElderlyDetailPage"
import { ElderlyFormDialog } from "@/src/components/elderly/ElderlyFormDialog"
import {
  EmptyState,
  LoadingState,
  LoadError,
} from "@/src/components/ui/resource-state"

function replaceProfile(id: string | null, expectedId: string | null) {
  if (window.location.pathname !== "/elderly") return
  const next = new URLSearchParams(window.location.search)
  if ((next.get("id") || null) !== expectedId) return
  if (id) next.set("id", id)
  else next.delete("id")
  window.history.replaceState(
    null,
    "",
    `/elderly${next.size ? `?${next}` : ""}`
  )
}

export default function ElderlyContainerPage() {
  const group = useCareGroup()
  const { role } = useAccountAccess()
  const auth = useCurrentUser()
  const selectedId = useSearchParams().get("id") || null
  const detail = useElderlyDetail(selectedId)
  const detailGroupId = detail.data?.care_group_id
  const groupId =
    detailGroupId ??
    (selectedId && detail.loading
      ? detail.lastResolved?.data?.care_group_id
      : null) ??
    group.currentGroupId
  const roster = useElderlyByGroup(groupId)
  const firstId = roster.profiles[0]?.id
  const accessibleGroup = group.groups.find((item) => item.id === groupId)
  const rosterError = roster.error ?? roster.refreshError
  const { switchGroup } = group
  const [addingFor, setAddingFor] = useState<string | null>(null)
  const canManage =
    !!auth.user &&
    !auth.error &&
    !group.error &&
    !group.refreshError &&
    accessibleGroup?.owner_id === auth.user.id

  useEffect(() => {
    if (detailGroupId && groupId === detailGroupId && accessibleGroup)
      switchGroup(detailGroupId)
  }, [detailGroupId, groupId, accessibleGroup, switchGroup])

  useEffect(() => {
    if (
      !selectedId &&
      !group.loading &&
      !group.error &&
      !roster.refreshing &&
      !rosterError &&
      firstId
    )
      replaceProfile(firstId, null)
  }, [
    selectedId,
    group.loading,
    group.error,
    roster.refreshing,
    rosterError,
    firstId,
  ])

  const loading = group.loading || roster.refreshing || !!firstId
  const chooseGroupBelow =
    role === "caregiver" &&
    !selectedId &&
    !!groupId &&
    !loading &&
    !group.error &&
    !rosterError
  const groupSelector = (
    <GroupSelector
      groups={group.groups}
      value={groupId}
      showSingle={chooseGroupBelow}
      variant={chooseGroupBelow ? "cards" : "select"}
      onChange={(id) => {
        setAddingFor(null)
        switchGroup(id)
        replaceProfile(null, selectedId)
      }}
    />
  )
  const emptyContent = group.error ? (
    <LoadError message={group.error} retry={group.refresh} />
  ) : rosterError ? (
    <LoadError message={rosterError} retry={roster.refresh} />
  ) : loading ? (
    <LoadingState>Đang mở hồ sơ...</LoadingState>
  ) : groupId ? (
    <EmptyState
      description="Chưa có người cao tuổi nào trong nhóm này / hoặc chưa được phân công."
      action={chooseGroupBelow ? groupSelector : undefined}
    />
  ) : (
    <NoGroups />
  )

  return (
    <>
      <ElderlyDetailPage
        id={selectedId}
        detail={detail}
        groupId={groupId}
        roster={roster}
        canManage={canManage}
        onAdd={groupId && canManage ? () => setAddingFor(groupId) : undefined}
        onDeleted={() => {
          roster.refresh()
          replaceProfile(null, selectedId)
        }}
        emptyContent={emptyContent}
        header={chooseGroupBelow ? null : groupSelector}
      />
      {groupId && (
        <ElderlyFormDialog
          open={canManage && addingFor === groupId}
          onOpenChange={(open) => {
            if (!open)
              setAddingFor((current) => (current === groupId ? null : current))
          }}
          groupId={groupId}
          onSubmit={async (payload) => {
            if (
              !canManage ||
              !("care_group_id" in payload) ||
              payload.care_group_id !== groupId
            )
              throw new UserFacingError(
                "Chỉ chủ nhóm được thêm người cao tuổi vào nhóm"
              )
            await createElderly(payload)
            roster.refresh()
          }}
        />
      )}
    </>
  )
}
