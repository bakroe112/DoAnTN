"use client"

import { useState } from "react"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import type {
  ElderlyProfile,
  CreateElderlyPayload,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import {
  createElderly,
  updateElderly,
  deleteElderly,
} from "@/lib/services/care-group"
import type { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { ElderlyCards } from "./ElderlyCards"
import { ElderlyFormDialog } from "./ElderlyFormDialog"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"

export function ElderlyWorkspace({
  groupId,
  resource,
  canManage,
  onChanged,
  onNavigate,
}: {
  groupId: string
  resource: ReturnType<typeof useElderlyByGroup>
  canManage: boolean
  onChanged: (deletedId?: string) => void
  onNavigate: () => void
}) {
  const [editing, setEditing] = useState<ElderlyProfile | null>(null)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [removing, setRemoving] = useState<ElderlyProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(payload: CreateElderlyPayload | UpdateElderlyPayload) {
    //  Let the form retain its values and show the error if the write fails.
    if (!canManage)
      throw new UserFacingError("Chỉ chủ nhóm được thay đổi hồ sơ")
    if (editing) await updateElderly(editing.id, payload)
    else await createElderly(payload as CreateElderlyPayload)
    resource.refresh()
    onChanged()
  }

  async function remove(id: string) {
    if (!canManage || deleting) return
    setDeleting(id)
    setError(null)
    try {
      await deleteElderly(id)
      setRemoving(null)
      resource.refresh()
      onChanged(id)
    } catch (reason) {
      setError(errorMessage(reason, "Không thể xóa hồ sơ"))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <Button
          onClick={() => {
            setEditing(null)
            setOpen(true)
          }}
        >
          Thêm người cao tuổi
        </Button>
      )}
      {resource.loading ? (
        <PageLoading />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : (
        <ElderlyCards
          profiles={resource.profiles}
          onNavigate={onNavigate}
          deleting={deleting}
          onEdit={
            canManage
              ? (profile) => {
                  setEditing(profile)
                  setOpen(true)
                }
              : undefined
          }
          onDelete={
            canManage
              ? (id) => {
                  setError(null)
                  setRemoving(
                    resource.profiles.find((profile) => profile.id === id) ??
                      null
                  )
                }
              : undefined
          }
        />
      )}
      {canManage && (
        <ConfirmDialog
          open={!!removing}
          onOpenChange={(value) => {
            if (!value) {
              setRemoving(null)
              setError(null)
            }
          }}
          title="Xác nhận xóa hồ sơ"
          description={
            <>
              Bạn có chắc chắn muốn xóa hồ sơ &quot;{removing?.full_name}&quot;?
            </>
          }
          confirmLabel="Xóa hồ sơ"
          busyLabel="Đang xóa..."
          busy={!!deleting}
          error={error}
          onConfirm={() => {
            if (removing) void remove(removing.id)
          }}
        />
      )}
      {canManage && (
        <ElderlyFormDialog
          open={open}
          onOpenChange={setOpen}
          groupId={groupId}
          elderly={editing}
          onSubmit={submit}
        />
      )}
    </div>
  )
}
