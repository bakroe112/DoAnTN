import { useEffect, useRef } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { getGroupAssignments } from "@/lib/services/care-group/assignments"
import type { CareGroupMember } from "@/lib/types/care-group"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "@/src/components/ui/resource-state"
import { AssignmentWorkspace } from "./AssignmentWorkspace"
import styles from "./assignments.module.css"

export function ElderlyAssignmentsPanel({
  id,
  groupId,
  caregivers,
  savingRef,
  onClose,
}: {
  id: string
  groupId: string
  caregivers: CareGroupMember[]
  savingRef: { current: boolean }
  onClose: () => void
}) {
  const panel = useRef<HTMLElement>(null)
  const resource = useResource(
    caregivers.length ? groupId : null,
    getGroupAssignments,
    "Không thể tải danh sách phân công."
  )
  const loadError = resource.error ?? resource.refreshError

  useEffect(() => {
    panel.current?.focus()
  }, [])

  return (
    <section
      ref={panel}
      id={id}
      tabIndex={-1}
      aria-label="Phân công chăm sóc"
      className={styles.panel}
    >
      <PageHeader as="h2" title="Phân công chăm sóc" />
      {caregivers.length === 0 ? (
        <EmptyState description="Nhóm chưa có người chăm sóc để phân công." />
      ) : loadError ? (
        <LoadError message={loadError} retry={resource.refresh} />
      ) : resource.data ? (
        <AssignmentWorkspace
          groupId={groupId}
          caregivers={caregivers}
          data={resource.data}
          savingRef={savingRef}
          focusPanel={() => panel.current?.focus()}
          onClose={onClose}
        />
      ) : (
        <LoadingState>Đang tải danh sách phân công...</LoadingState>
      )}
    </section>
  )
}
