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
import { ElderlyProfileHeader } from "@/src/components/elderly/ElderlyProfileHeader"
import { Button } from "@/src/components/ui/button"
import { PageHeader } from "@/src/components/ui/page-header"
import { Callout } from "@/src/components/shared/callout"
import { MedicationBrowser } from "./MedicationBrowser"
import { MedicationForm } from "./MedicationForm"
import { DeleteConfirmDialog } from "./DeleteConfirmDialog"
import { DoseRecordDialog } from "./DoseRecordDialog"
import { PrnIntakeDialog } from "./PrnIntakeDialog"
import { useElderlyMedications } from "./use-elderly-medications"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"

interface Props {
  elderlyId: string
  profiles: ElderlyProfile[]
  canManage: boolean
  onSelect: (id: string) => void
  section?: "medications" | "schedule"
}

export function MedicationWorkspace({
  elderlyId,
  profiles,
  canManage,
  onSelect,
  section,
}: Props) {
  const { medications, logs, doses, now, loading, error, reload } =
    useElderlyMedications(elderlyId)
  const [formOpen, setFormOpen] = useState(false)
  const [addPackage, setAddPackage] = useState(false)
  const [editing, setEditing] = useState<Medication | null>(null)
  const [deleting, setDeleting] = useState<Medication | null>(null)
  const [updating, setUpdating] = useState<ScheduledDose | null>(null)
  const [prnMedication, setPrnMedication] = useState<Medication | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const profile = profiles.find((p) => p.id === elderlyId)
  const currentPrn =
    prnMedication &&
    medications.find((medication) => medication.id === prnMedication.id)
  const canRecordPrn =
    !loading &&
    currentPrn?.use_mode === "as_needed" &&
    treatmentStatus(currentPrn, now) === "active"

  async function save(payload: CreateMedicationPayload) {
    if (!canManage || !profiles.some((p) => p.id === payload.elderly_id))
      throw new UserFacingError("Bạn không có quyền lưu thuốc cho hồ sơ này")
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

  function openCreate(isPackage: boolean) {
    setEditing(null)
    setAddPackage(isPackage)
    setFormOpen(true)
  }

  const addAction = canManage && section !== "schedule" && (
    <div className="flex flex-wrap gap-2">
      <Button disabled={loading || !!error} onClick={() => openCreate(false)}>
        Thêm thuốc
      </Button>
      <Button
        variant="outline"
        disabled={loading || !!error}
        onClick={() => openCreate(true)}
      >
        Thêm toa / gói thuốc
      </Button>
    </div>
  )

  return (
    <div className="min-w-0 flex-1 space-y-5">
      {!section && profile ? (
        <ElderlyProfileHeader profile={profile} as="h2" actions={addAction} />
      ) : (
        <PageHeader
          as="h2"
          title={section === "schedule" ? "Lịch uống thuốc" : "Quản lý thuốc"}
          actions={addAction}
        />
      )}
      {!canManage && (
        <Callout>
          <p>
            Bạn có thể xem thuốc và ghi nhận việc uống thuốc. Chủ nhóm quản lý
            thông tin thuốc và lịch uống, hoặc cấp quyền cho thành viên.
          </p>
        </Callout>
      )}
      <MedicationBrowser
        key={elderlyId}
        section={section}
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
        addPackage={addPackage}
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
