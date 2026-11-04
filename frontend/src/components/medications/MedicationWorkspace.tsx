"use client"

import { useState } from "react"
import type {
  CreateMedicationPayload,
  Medication,
  MedicationStatus,
} from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { medicationService } from "@/lib/services/medication"
import { Button } from "@/src/components/ui/button"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationList } from "./MedicationList"
import { MedicationForm } from "./MedicationForm"
import { MedicationLogView } from "./MedicationLogView"
import { DeleteConfirmDialog } from "./DeleteConfirmDialog"
import { StatusUpdateDialog } from "./StatusUpdateDialog"
import { useElderlyMedications } from "./use-elderly-medications"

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
  const { medications, logs, loading, error, reload } =
    useElderlyMedications(elderlyId)
  const [tab, setTab] = useState<"list" | "logs">("list")
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Medication | null>(null)
  const [deleting, setDeleting] = useState<Medication | null>(null)
  const [updating, setUpdating] = useState<Medication | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const selectedName = profiles.find((p) => p.id === elderlyId)?.full_name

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
    } catch {
      setActionError(
        "Không thể xóa thuốc. Vui lòng kiểm tra quyền truy cập và thử lại."
      )
    } finally {
      setBusy(false)
    }
  }

  async function record(status: MedicationStatus, notes?: string) {
    if (!updating || busy) return
    setBusy(true)
    setActionError(null)
    try {
      await medicationService.recordMedicationIntake(updating.id, status, notes)
      setUpdating(null)
      await reload()
    } catch {
      setActionError("Không thể ghi nhận việc uống thuốc. Vui lòng thử lại.")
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
          thông tin thuốc và lịch uống.
        </p>
      )}
      <div className="flex gap-2" role="tablist" aria-label="Quản lý thuốc">
        <Button
          role="tab"
          aria-selected={tab === "list"}
          variant={tab === "list" ? "default" : "outline"}
          onClick={() => setTab("list")}
        >
          Danh sách thuốc
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "logs"}
          variant={tab === "logs" ? "default" : "outline"}
          onClick={() => setTab("logs")}
        >
          Lịch sử uống thuốc
        </Button>
      </div>
      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}
      {error ? (
        <div role="alert" className="space-y-3 text-sm text-destructive">
          <p>{error}</p>
          <Button variant="outline" onClick={() => void reload()}>
            Thử lại
          </Button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((id) => (
            <Skeleton key={id} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : tab === "logs" ? (
        <div className="mx-auto max-w-3xl">
          <MedicationLogView logs={logs} />
        </div>
      ) : (
        <MedicationList medications={medications} canManage={canManage}
          onEdit={(med) => { setEditing(med); setFormOpen(true) }}
          onDelete={(med) => { setActionError(null); setDeleting(med) }}
          onRecord={(med) => { setActionError(null); setUpdating(med) }} />
      )}
      {canManage && (
        <MedicationForm
          open={formOpen}
          onOpenChange={setFormOpen}
          medication={editing}
          onSubmit={save}
          elderlyProfiles={profiles}
          selectedElderlyId={elderlyId}
        />
      )}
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
        <StatusUpdateDialog
          key={updating.id}
          open
          onOpenChange={(open) => {
            if (!open && !busy) {
              setUpdating(null)
              setActionError(null)
            }
          }}
          onConfirm={record}
          loading={busy}
          medicationName={updating.name}
          currentStatus={
            updating.status === "PENDING" ? "TAKEN" : updating.status
          }
          error={actionError}
        />
      )}
    </div>
  )
}
