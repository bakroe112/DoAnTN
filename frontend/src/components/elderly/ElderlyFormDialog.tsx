"use client"

import { useState } from "react"
import type {
  CreateElderlyPayload,
  UpdateElderlyPayload,
  ElderlyProfile,
} from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { ElderlyFormFields, initialElderlyForm } from "./ElderlyFormFields"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  elderly?: ElderlyProfile | null
  onSubmit: (data: CreateElderlyPayload | UpdateElderlyPayload) => Promise<void>
}

function ElderlyForm({ groupId, elderly, onSubmit, onOpenChange }: Props) {
  const [data, setData] = useState(() => initialElderlyForm(elderly))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    if (!data.full_name.trim()) {
      setError("Vui lòng nhập họ tên")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        ...data,
        full_name: data.full_name.trim(),
        date_of_birth: data.date_of_birth || null,
      }
      await onSubmit(elderly ? payload : { ...payload, care_group_id: groupId })
      onOpenChange(false)
    } catch (reason) {
      setError(errorMessage(reason, "Không thể lưu người cao tuổi"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={saving}>
        <ElderlyFormFields data={data} onChange={setData} />
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={saving}
        >
          Hủy
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Đang lưu..." : elderly ? "Cập nhật" : "Thêm mới"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ElderlyFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.elderly
              ? "Sửa thông tin người cao tuổi"
              : "Thêm người cao tuổi"}
          </DialogTitle>
          <DialogDescription>
            Thông tin người cao tuổi trong nhóm chăm sóc
          </DialogDescription>
        </DialogHeader>
        {props.open && (
          <ElderlyForm
            key={`${props.groupId}:${props.elderly?.id ?? "new"}`}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
