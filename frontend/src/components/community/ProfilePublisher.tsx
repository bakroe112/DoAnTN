"use client"

import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listEntries } from "@/lib/services/community/entries"
import { getCaregiverDetails } from "@/lib/services/caregiver"
import { CARE_SKILLS, emptyCriteria } from "@/lib/community/constants"
import { EntryForm } from "./EntryForm"
import { CommunityGate } from "./CommunityShared"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import type { CommunityEntry } from "@/lib/types/community"

async function loadPublisher(userId: string) {
  const [entries, details] = await Promise.all([
    listEntries(JSON.stringify({ kind: "profile", mine: true, author: userId })),
    getCaregiverDetails(userId),
  ])
  if (entries.length) return entries[0]
  const profile = details.profile
  const skills = (profile?.skills ?? []).flatMap((s) => {
    const key = Object.entries(CARE_SKILLS).find(([k, v]) => k === s || v === s)?.[0]
    return key ? [key] : []
  })
  return {
    kind: "profile",
    title: "Hồ sơ nhận chăm sóc",
    body: profile?.introduction ?? "",
    criteria: { ...emptyCriteria(), years: profile?.years_experience ?? 0, skills },
  } as CommunityEntry
}
export function ProfilePublisher() {
  const account = useCommunity()
  const resource = useResource(
    account.profile?.account_role === "caregiver" ? (account.user?.id ?? null) : null,
    loadPublisher,
    "Không thể tải hồ sơ nhận chăm sóc"
  )
  return (
    <CommunityGate account={account}>
      {account.profile?.account_role !== "caregiver" ? (
        <div className="workspace">
          <EmptyState description="Hồ sơ nhận việc dành cho tài khoản người chăm sóc." />
        </div>
      ) : resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : (
        resource.data && <EntryForm initial={resource.data} profile />
      )}
    </CommunityGate>
  )
}
