"use client"

import { useState } from "react"
import type {
  CreateMedicationPayload,
  Medication,
  ScheduledDose,
} from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { treatmentStatus } from "@/lib/medication-plan"
import { medicationService } from "@/lib/services/medication"
import { Button } from "@/src/components/ui/button"
import { MedicationBrowser } from "./MedicationBrowser"
import { MedicationForm } from "./MedicationForm"
import { DeleteConfirmDialog } from "./DeleteConfirmDialog"
import { DoseRecordDialog } from "./DoseRecordDialog"
import { PrnIntakeDialog } from "./PrnIntakeDialog"
import { useElderlyMedications } from "./use-elderly-medications"
import { errorMessage } from "@/lib/utils/error-message"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

interface Props {
  elderlyId: string
  profiles: ElderlyProfile[]
  canManage: boolean
  onSelect: (id: string) => void
}

export function MedicationWorkspace({
  elderlyId,
  profiles,
  canManage,
  onSelect,
}: Props) {
  const { medications, logs, doses, now, loading, error, reload } =
    useElderlyMedications(elderlyId)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Medication | null>(null)
  const [deleting, setDeleting] = useState<Medication | null>(null)
  const [updating, setUpdating] = useState<ScheduledDose | null>(null)
  const [prnMedication, setPrnMedication] = useState<Medication | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const selectedName = profiles.find((p) => p.id === elderlyId)?.full_name
  const currentPrn =
    prnMedication &&
    medications.find((medication) => medication.id === prnMedication.id)
  const canRecordPrn =
    !loading &&
    currentPrn?.use_mode === "as_needed" &&
    treatmentStatus(currentPrn, now) === "active"

  async function save(payload: CreateMedicationPayload) {
    if (!canManage || !profiles.some((p) => p.id === payload.elderly_id))
      throw new Error("Bạn không có quyền lưu thuốc cho hồ sơ này")
    if (editing) await medicationService.updateMedication(editing.id, payload)
    else await medicationService.createMedication(payload)
    if (payload.elderly_id !== elderlyId) onSelect(payload.elderly_id)
    else await reload()
  }

  async function remove() {
    if (!deleting || !canManage || busy) return
    setBusy(true)
    setActionError(null)
    try {
      await medicationService.deleteMedication(deleting.id)
      setDeleting(null)
      await reload()
    } catch (cause) {
      setActionError(errorMessage(cause, "Không thể ngừng thuốc"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Thuốc của{" "}
          <span className="font-medium text-foreground">{selectedName}</span>
        </p>
        {canManage && (
          <Button
            disabled={loading || !!error}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Thêm thuốc
          </Button>
        )}
      </div>
      {!canManage && (
        <p className="text-sm text-muted-foreground">
          Bạn có thể xem thuốc và ghi nhận việc uống thuốc. Chủ nhóm quản lý
          thông tin thuốc và lịch uống, hoặc cấp quyền cho thành viên.
        </p>
      )}
      <FeedbackMessage>{actionError}</FeedbackMessage>
      <MedicationBrowser
        key={elderlyId}
        logs={logs}
        loading={loading}
        error={error}
        medications={medications}
        doses={doses}
        now={now}
        canManage={canManage}
        onEdit={(med) => {
          setEditing(med)
          setFormOpen(true)
        }}
        onDelete={(med) => {
          setActionError(null)
          setDeleting(med)
        }}
        onRecord={(dose) => {
          setActionError(null)
          setUpdating(dose)
        }}
        onRecordPrn={setPrnMedication}
        onChanged={reload}
      />
      <MedicationForm
        open={formOpen}
        onOpenChange={setFormOpen}
        medication={editing}
        onSubmit={save}
        elderlyProfiles={profiles}
        selectedElderlyId={elderlyId}
        canManage={canManage}
      />
      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setDeleting(null)
            setActionError(null)
          }
        }}
        onConfirm={() => void remove()}
        loading={busy}
        medicationName={deleting?.name}
        error={actionError}
      />
      {updating && (
        <DoseRecordDialog
          key={`${updating.medication_id}:${updating.scheduled_time}`}
          dose={updating}
          doses={doses}
          onClose={() => setUpdating(null)}
          onReload={reload}
        />
      )}
      {prnMedication && (
        <PrnIntakeDialog
          key={prnMedication.id}
          medication={currentPrn ?? prnMedication}
          canRecord={canRecordPrn}
          onClose={() => setPrnMedication(null)}
          onChanged={reload}
        />
      )}
    </div>
  )
}
