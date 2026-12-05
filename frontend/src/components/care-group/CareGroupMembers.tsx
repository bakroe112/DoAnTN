"use client"

import { useId, useRef, useState } from "react"
import { LinkSquare02Icon, MailAdd01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCareGroupDetails } from "@/lib/hooks/use-care-group-details"
import { cn } from "@/lib/utils"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import { Button } from "@/src/components/ui/button"
import { PageHeader } from "@/src/components/ui/page-header"
import { LoadError } from "@/src/components/ui/resource-state"
import { Skeleton } from "@/src/components/ui/skeleton"
import { ElderlyAssignmentsPanel } from "./ElderlyAssignmentsPanel"
import { InviteSection } from "./InviteSection"
import { MemberList } from "./MemberList"
import styles from "./care-group.module.css"

export function CareGroupMembers({
  groupId,
  isOwner,
}: {
  groupId: string
  isOwner: boolean
}) {
  const details = useCareGroupDetails(groupId, isOwner)
  const [assigning, setAssigning] = useState(false)
  const assignmentId = useId()
  const assignmentButtonRef = useRef<HTMLButtonElement>(null)
  const savingRef = useRef(false)
  const canAssign = isOwner && !details.loading && !details.membersError
  const assignmentOpen = canAssign && assigning

  function closeAssignments() {
    setAssigning(false)
    assignmentButtonRef.current?.focus()
  }

  return (
    <div className={cn(styles.layout, isOwner && styles.withInvitations)}>
      <section
        aria-label="Thành viên"
        className={cn("min-w-0", styles.members)}
      >
        <PageHeader
          as="h2"
          title="Thành viên"
          className="border-b pb-3"
          titleClassName="text-brand-ink"
          actions={
            canAssign && (
              <Button
                ref={assignmentButtonRef}
                size="lg"
                variant="primary-outline"
                aria-expanded={assignmentOpen}
                aria-controls={assignmentOpen ? assignmentId : undefined}
                onClick={() => {
                  if (savingRef.current) return
                  if (assignmentOpen) closeAssignments()
                  else setAssigning(true)
                }}
              >
                <HugeiconsIcon icon={LinkSquare02Icon} aria-hidden="true" />
                Phân công chăm sóc
              </Button>
            )
          }
        />
        <div hidden={assignmentOpen} className="mt-4">
          {details.loading ? (
            <Skeleton className="h-20" />
          ) : details.membersError ? (
            <LoadError message={details.membersError} retry={details.refresh} />
          ) : (
            <MemberList
              members={details.members}
              isOwner={isOwner}
              onRefresh={details.refresh}
            />
          )}
        </div>
      </section>
      {isOwner && (
        <div hidden={assignmentOpen}>
          <ProfilePanel
            title="Mời thành viên"
            icon={MailAdd01Icon}
            heading="h2"
            aria-label="Mời thành viên"
          >
            <InviteSection
              groupId={groupId}
              invitations={details.invitations}
              loading={details.loading}
              loadError={details.invitationsError}
              onRefresh={details.refresh}
            />
          </ProfilePanel>
        </div>
      )}
      {assignmentOpen && (
        <ElderlyAssignmentsPanel
          id={assignmentId}
          groupId={groupId}
          caregivers={details.members.filter(
            (member) => member.role === "caregiver"
          )}
          savingRef={savingRef}
          onClose={closeAssignments}
        />
      )}
    </div>
  )
}
