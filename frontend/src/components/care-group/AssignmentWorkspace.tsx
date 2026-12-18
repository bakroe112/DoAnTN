import { useState } from "react"
import {
  deployElderlyAssignments,
  type getGroupAssignments,
  type AssignmentChange,
} from "@/lib/services/care-group/assignments"
import type { CareGroupMember } from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { AssignmentRoster } from "./AssignmentRoster"
import { ElderlyAssignmentPicker } from "./ElderlyAssignmentPicker"
import styles from "./assignments.module.css"

type AssignmentData = Awaited<ReturnType<typeof getGroupAssignments>>
type AssignmentProps = { groupId: string; caregivers: CareGroupMember[] }

export function AssignmentWorkspace({
  groupId,
  caregivers,
  data,
  savingRef,
  focusPanel,
  onClose,
}: AssignmentProps & {
  data: AssignmentData
  savingRef: { current: boolean }
  focusPanel: () => void
  onClose: () => void
}) {
  const [memberId, setMemberId] = useState(caregivers[0].id)
  const [changes, setChanges] = useState<AssignmentChange[]>([])
  const [picker, setPicker] = useState<{ replacing: string | null } | null>(
    null
  )
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const member =
    caregivers.find((item) => item.id === memberId) ?? caregivers[0]
  const initial = new Set(
    data.links
      .filter((link) => link.member_id === member.id)
      .map((link) => link.elderly_id)
  )
  const selected = new Set(initial)
  for (const change of changes.filter((item) => item.member_id === member.id)) {
    if (change.assigned) selected.add(change.elderly_id)
    else selected.delete(change.elderly_id)
  }

  function updateSelection(edits: string[], assignedId?: string) {
    setChanges((current) => [
      ...current.filter(
        (change) =>
          change.member_id !== member.id || !edits.includes(change.elderly_id)
      ),
      ...edits.flatMap((id) => {
        const assigned = id === assignedId
        return assigned === initial.has(id)
          ? []
          : [{ member_id: member.id, elderly_id: id, assigned }]
      }),
    ])
    setSaveError(null)
  }

  async function handleDeploy() {
    if (savingRef.current || !changes.length) return
    savingRef.current = true
    setBusy(true)
    setSaveError(null)
    try {
      await deployElderlyAssignments(groupId, changes)
      onClose()
    } catch (error) {
      setSaveError(
        errorMessage(error, "Không thể lưu phân công. Vui lòng thử lại.")
      )
    } finally {
      savingRef.current = false
      setBusy(false)
    }
  }

  function showPicker(next: typeof picker) {
    setPicker(next)
    focusPanel()
  }

  return (
    <>
      {picker ? (
        <ElderlyAssignmentPicker
          elders={data.elders}
          replacing={picker.replacing}
          selected={selected}
          onBack={() => showPicker(null)}
          onSelect={(id) => {
            const previous = picker.replacing
            updateSelection(
              previous && previous !== id ? [previous, id] : [id],
              id
            )
            showPicker(null)
          }}
        />
      ) : (
        <>
          <AssignmentRoster
            caregivers={caregivers}
            member={member}
            elders={data.elders.filter((elder) => selected.has(elder.id))}
            disabled={busy}
            onMember={setMemberId}
            onPick={(replacing) => showPicker({ replacing })}
            onRemove={(id) => updateSelection([id])}
          />
          {saveError && (
            <p role="alert" className="text-sm text-danger-ink">
              {saveError}
            </p>
          )}
          <footer className={styles.actions}>
            <Button
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button
              size="lg"
              disabled={busy || !changes.length}
              onClick={handleDeploy}
            >
              {busy ? "Đang lưu phân công..." : "Xác nhận"}
            </Button>
          </footer>
        </>
      )}
    </>
  )
}
