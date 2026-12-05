"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAccountAccess } from "@/lib/hooks/use-account-access"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { reminderUrl } from "@/lib/notifications/reminder-window"
import { cn } from "@/lib/utils"
import { GroupSelector } from "@/src/components/care-group/GroupState"
import { MedicationGroup } from "@/src/components/medications/MedicationGroup"
import { buttonVariants } from "@/src/components/ui/button"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"
import styles from "@/src/components/elderly/elderly-detail.module.css"
import stageStyles from "@/src/components/shared/workspace-stage.module.css"

export default function MedicationsPage() {
  const search = useSearchParams()
  const router = useRouter()
  const { role } = useAccountAccess()
  const group = useCareGroup(search.get("groupId"))

  return (
    <div className={cn("medications-page", styles.stage)}>
      <header className={stageStyles.top}>
        <h1 className={stageStyles.topTitle}>Quản lý thuốc</h1>
      </header>
      <div className={group.groups.length ? styles.groupLayout : undefined}>
        {group.groups.length > 0 && (
          <nav
            className={styles.groupNavigation}
            aria-labelledby="medication-groups"
          >
            <h2 id="medication-groups" className={styles.rosterTitle}>
              Nhóm chăm sóc
            </h2>
            <ul className={styles.groupList}>
              {group.groups.map(({ id, name }) => (
                <li key={id}>
                  <Link
                    href={reminderUrl(id)}
                    aria-current={
                      id === group.currentGroupId ? "page" : undefined
                    }
                    className={cn(
                      buttonVariants({ variant: "ghost" }),
                      styles.section,
                      "w-full wrap-anywhere"
                    )}
                    prefetch={false}
                    replace
                    scroll={false}
                    onNavigate={() => group.switchGroup(id)}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {group.loading ? (
          <PageLoading />
        ) : group.error ? (
          <div className={styles.contentPadding}>
            <LoadError message={group.error} retry={group.refresh} />
          </div>
        ) : group.currentGroupId ? (
          <MedicationGroup
            key={group.currentGroupId}
            groupId={group.currentGroupId}
            preferredElderlyId={search.get("elderlyId")}
            emptyGroupSelector={
              role === "caregiver" && (
                <GroupSelector
                  groups={group.groups}
                  value={group.currentGroupId}
                  onChange={(id) => {
                    group.switchGroup(id)
                    router.replace(reminderUrl(id), { scroll: false })
                  }}
                  showSingle
                  variant="cards"
                />
              )
            }
          />
        ) : (
          <div className={styles.contentPadding}>
            <EmptyState description="Bạn chưa có nhóm chăm sóc. Hãy tạo hoặc tham gia nhóm để quản lý thuốc." />
          </div>
        )}
      </div>
    </div>
  )
}
