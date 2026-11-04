"use client"

import { useCallback, useEffect, useState } from "react"
import { getGroupInvitations, getGroupMembers } from "@/lib/services/care-group"
import type { CareGroupInvitation, CareGroupMember } from "@/lib/types/care-group"

interface GroupDetails {
  groupId: string
  isOwner: boolean
  revision: number
  members: CareGroupMember[]
  invitations: CareGroupInvitation[]
  membersError: string | null
  invitationsError: string | null
}

function loadError(reason: unknown, fallback: string) {
  if (reason && typeof reason === "object" && "message" in reason &&
      typeof reason.message === "string") {
    return `${fallback}: ${reason.message}`
  }
  return fallback
}

export function useCareGroupDetails(groupId: string | null, isOwner: boolean) {
  const [details, setDetails] = useState<GroupDetails | null>(null)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    if (!groupId) return
    const requestedGroupId = groupId
    let active = true

    async function load() {
      const [members, invitations] = await Promise.allSettled([
        getGroupMembers(requestedGroupId),
        isOwner ? getGroupInvitations(requestedGroupId) : Promise.resolve([]),
      ])
      if (!active) return
      setDetails({
        groupId: requestedGroupId, isOwner, revision,
        members: members.status === "fulfilled" ? members.value : [],
        invitations: invitations.status === "fulfilled" ? invitations.value : [],
        membersError: members.status === "rejected"
          ? loadError(members.reason, "Không thể tải danh sách thành viên") : null,
        invitationsError: invitations.status === "rejected"
          ? loadError(invitations.reason, "Không thể tải danh sách lời mời") : null,
      })
    }

    void load()
    return () => { active = false }
  }, [groupId, isOwner, revision])

  //  Hide stale results while switching groups or retrying a request.
  const current = details?.groupId === groupId && details?.isOwner === isOwner &&
    details?.revision === revision ? details : null

  return {
    members: current?.members ?? [],
    invitations: current?.invitations ?? [],
    membersError: current?.membersError ?? null,
    invitationsError: current?.invitationsError ?? null,
    loading: Boolean(groupId) && !current,
    refresh,
  }
}
