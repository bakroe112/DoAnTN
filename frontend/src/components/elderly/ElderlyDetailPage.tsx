"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import type {
  useElderlyByGroup,
  useElderlyDetail,
} from "@/lib/hooks/use-elderly"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { HealthWorkspace } from "@/src/components/health/HealthWorkspace"
import { HealthSummary } from "@/src/components/health/HealthSummary"
import { MedicationWorkspace } from "@/src/components/medications/MedicationWorkspace"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { ElderlyInfo } from "./ElderlyInfo"
import { ElderlyProfileHeader } from "./ElderlyProfileHeader"
import {
  ElderlyProfileNavigation,
  ElderlySectionNavigation,
  type ElderlySection,
} from "./ElderlyDetailNavigation"
import styles from "./elderly-detail.module.css"
import stageStyles from "../shared/workspace-stage.module.css"

export function ElderlyDetailPage({
  id,
  detail,
  groupId,
  roster,
  canManage,
  onAdd,
  onDeleted,
  header,
  emptyContent,
}: {
  id: string | null
  detail: ReturnType<typeof useElderlyDetail>
  groupId: string | null
  roster: ReturnType<typeof useElderlyByGroup>
  canManage: boolean
  onAdd?: () => void
  onDeleted: () => void
  header: ReactNode
  emptyContent: ReactNode
}) {
  const profile = detail.data
  const permissions = useCarePermissions(groupId)
  const [section, setSection] = useState<ElderlySection>("health")
  const [visits, setVisits] = useState({ id, sections: [] as ElderlySection[] })
  const start = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const isReady = !!profile
  const visited = visits.id === id ? visits.sections : []
  const seen = (item: ElderlySection) =>
    section === item || visited.includes(item)
  const showingMedication = section === "medications" || section === "schedule"

  useEffect(() => {
    if (
      !isReady ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return
    const animation = content.current?.animate(
      [
        { opacity: 0.55, transform: "translateX(10px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 260, easing: "cubic-bezier(.2,.7,.3,1)" }
    )
    return () => animation?.cancel()
  }, [id, isReady, section])

  function returnToStart() {
    if (start.current && start.current.getBoundingClientRect().top < 0)
      start.current.scrollIntoView({ behavior: "instant" })
  }

  function selectSection(next: ElderlySection) {
    if (next === section) return
    setVisits({ id, sections: [...new Set([...visited, section, next])] })
    setSection(next)
    returnToStart()
  }

  return (
    <div ref={start} className={styles.stage}>
      <header className={stageStyles.top}>
        <p className={stageStyles.topTitle}>Danh sách người cao tuổi</p>
        {header}
      </header>
      <div className={styles.layout}>
        {id && (
          <ElderlySectionNavigation
            section={section}
            onSelect={selectSection}
          />
        )}
        <ElderlyProfileNavigation
          id={id}
          profile={profile}
          resource={roster}
          onNavigate={returnToStart}
          onAdd={onAdd}
        />
        {id ? (
          <div
            id="elderly-section-content"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`elderly-section-${section}`}
            aria-busy={detail.loading}
            className={styles.center}
          >
            {detail.loading ? (
              <LoadingState>Đang tải hồ sơ...</LoadingState>
            ) : detail.error ? (
              <LoadError message={detail.error} retry={detail.refresh} />
            ) : !profile ? (
              <FeedbackMessage>
                Không tìm thấy hồ sơ hoặc bạn không có quyền truy cập.
              </FeedbackMessage>
            ) : (
              <div key={id} className="min-w-0 space-y-5">
                <ElderlyProfileHeader
                  profile={profile}
                  onDeleted={canManage ? onDeleted : undefined}
                  onAvatarSaved={
                    canManage
                      ? () => {
                          detail.refresh()
                          roster.refresh()
                        }
                      : undefined
                  }
                />
                {permissions.error && (
                  <LoadError
                    message={permissions.error}
                    retry={permissions.refresh}
                  />
                )}
                {detail.refreshError && (
                  <LoadError
                    message={detail.refreshError}
                    retry={detail.refresh}
                  />
                )}
                <div ref={content} className="min-w-0">
                  {seen("info") && (
                    <div hidden={section !== "info"}>
                      <ElderlyInfo
                        profile={profile}
                        canEdit={canManage}
                        onSaved={() => {
                          detail.refresh()
                          roster.refresh()
                        }}
                      />
                    </div>
                  )}
                  {seen("health") && (
                    <div hidden={section !== "health"}>
                      <HealthWorkspace
                        elderlyId={id}
                        canEdit={permissions.canEditHealth}
                      />
                    </div>
                  )}
                  {(seen("medications") || seen("schedule")) && (
                    <div hidden={!showingMedication}>
                      <MedicationWorkspace
                        section={
                          section === "schedule" ? "schedule" : "medications"
                        }
                        elderlyId={id}
                        profiles={[profile]}
                        canManage={permissions.canManageMedications}
                        onSelect={() => {}}
                      />
                    </div>
                  )}
                  {section === "summary" && <HealthSummary profile={profile} />}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.center}>{emptyContent}</div>
        )}
      </div>
    </div>
  )
}
