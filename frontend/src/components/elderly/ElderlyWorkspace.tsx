"use client"

import { useState } from "react"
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
import { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { GroupLoading, LoadError } from "@/src/components/care-group/GroupState"
import { ElderlyCards } from "./ElderlyCards"
import { ElderlyFormDialog } from "./ElderlyFormDialog"

export function ElderlyWorkspace({
  groupId,
  canManage,
  onChanged,
}: {
  groupId: string
  canManage: boolean
  onChanged: () => void
}) {
  const resource = useElderlyByGroup(groupId)
  const [editing, setEditing] = useState<ElderlyProfile | null>(null)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(payload: CreateElderlyPayload | UpdateElderlyPayload) {
    //  Let the form retain its values and show the error if the write fails.
    if (!canManage) throw new Error("Chỉ chủ nhóm được thay đổi hồ sơ")
    if (editing) await updateElderly(editing.id, payload)
    else await createElderly(payload as CreateElderlyPayload)
    resource.refresh()
    onChanged()
  }

  async function remove(id: string) {
    if (
      !canManage ||
      deleting ||
      !confirm("Bạn có chắc chắn muốn xóa hồ sơ này?")
    )
      return
    setDeleting(id)
    setError(null)
    try {
      await deleteElderly(id)
      resource.refresh()
      onChanged()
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
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {resource.loading ? (
        <GroupLoading />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : (
        <ElderlyCards
          profiles={resource.profiles}
          deleting={deleting}
          onEdit={
            canManage
              ? (profile) => {
                  setEditing(profile)
                  setOpen(true)
                }
              : undefined
          }
          onDelete={canManage ? remove : undefined}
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
