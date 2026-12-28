"use client"

import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { loadFeedbackPermissions } from "@/lib/services/community/care-feedback"
import { CareFeedbackReport } from "./CareFeedbackReport"
import { CareReviews } from "./CareReviews"

export function CarePeerActions({ peer }: { peer: string }) {
  const account = useCommunity()
  const viewer = account.user?.id
  const visible = Boolean(viewer && viewer !== peer && !account.isAdmin)
  const permissions = useResource(visible ? peer : null, loadFeedbackPermissions, "Không thể tải quyền báo cáo.")
  return permissions.data?.canReport ? <CareFeedbackReport key={peer} kind="account" target={peer} /> : null
}

export function CarePeerReviews({ peer }: { peer: string }) {
  const { role, user } = useCommunity()
  if (role !== "owner" || !user || user.id === peer) return null
  return <CareReviews key={peer} peer={peer} viewer={user.id} />
}
