"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ReactNode } from "react"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import { reminderUrl } from "@/lib/notifications/reminder-window"
import { ElderlyProfileNavigation } from "@/src/components/elderly/ElderlyDetailNavigation"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import { MedicationWorkspace } from "./MedicationWorkspace"
import styles from "../elderly/elderly-detail.module.css"

export function MedicationGroup({
  groupId,
  preferredElderlyId,
  emptyGroupSelector,
}: {
  groupId: string
  preferredElderlyId: string | null
  emptyGroupSelector?: ReactNode
}) {
  const router = useRouter()
  const roster = useElderlyByGroup(groupId)
  const permissions = useCarePermissions(groupId)
  const { profiles } = roster
  const profile =
    profiles.find(({ id }) => id === preferredElderlyId) ?? profiles[0]

  return (
    <div className="min-w-0">
      {profile && (
        <ElderlyProfileNavigation
          id={profile.id}
          profile={profile}
          resource={roster}
          profileHref={(id) => reminderUrl(groupId, id)}
          replace
        />
      )}
      <div className={`${styles.contentPadding} space-y-5`}>
        {permissions.error && (
          <LoadError message={permissions.error} retry={permissions.refresh} />
        )}
        {roster.loading ? (
          <PageLoading />
        ) : roster.error ? (
          <LoadError message={roster.error} retry={roster.refresh} />
        ) : profile ? (
          <MedicationWorkspace
            key={profile.id}
            elderlyId={profile.id}
            profiles={profiles}
            canManage={permissions.canManageMedications}
            onSelect={(id) =>
              router.replace(reminderUrl(groupId, id), { scroll: false })
            }
          />
        ) : (
          <EmptyState
            description="Nhóm chưa có người cao tuổi để quản lý thuốc."
            action={
              <div className="space-y-2">
                {emptyGroupSelector}
                <Link href="/elderly" className="text-sm text-brand-ink underline">
                  Xem hồ sơ người cao tuổi
                </Link>
              </div>
            }
          />
        )}
      </div>
    </div>
  )
}
