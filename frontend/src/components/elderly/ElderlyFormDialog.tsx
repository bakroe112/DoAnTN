"use client"

import { useState } from "react"
import type {
  CreateElderlyPayload,
  UpdateElderlyPayload,
  ElderlyProfile,
} from "@/lib/types/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { dialablePhone } from "@/lib/emergency-contact"
import {
  PersistentDialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { ElderlyFormFields, initialElderlyForm } from "./ElderlyFormFields"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { DialogActions } from "@/src/components/ui/form-actions"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  elderly?: ElderlyProfile | null
  disabled?: boolean
  onSubmit: (data: CreateElderlyPayload | UpdateElderlyPayload) => Promise<void>
}

function ElderlyForm({
  groupId,
  elderly,
  disabled,
  onSubmit,
  onOpenChange,
}: Props) {
  const [data, setData] = useState(() => initialElderlyForm(elderly))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (saving || disabled) return
    setError(null)
    if (!data.full_name.trim()) {
      setNameError("Vui lòng nhập họ tên.")
      return
    }
    const contactPhone = data.emergency_contact_phone.trim()
    if (contactPhone && !dialablePhone(contactPhone)) {
      setPhoneError("Vui lòng nhập số điện thoại liên hệ khẩn cấp hợp lệ.")
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...data,
        full_name: data.full_name.trim(),
        date_of_birth: data.date_of_birth || null,
        emergency_contact: data.emergency_contact.trim(),
        emergency_contact_phone: contactPhone,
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
      <fieldset disabled={saving || disabled}>
        <ElderlyFormFields
          data={data}
          nameError={nameError}
          phoneError={phoneError}
          onChange={(next) => {
            if (next.full_name !== data.full_name) setNameError(null)
            if (next.emergency_contact_phone !== data.emergency_contact_phone) setPhoneError(null)
            setData(next)
          }}
        />
      </fieldset>
      <FeedbackMessage>{error}</FeedbackMessage>
      <DialogActions
        busy={saving}
        disabled={disabled}
        confirmLabel={elderly ? "Cập nhật" : "Thêm mới"}
        busyLabel="Đang lưu..."
        onCancel={() => onOpenChange(false)}
      />
    </form>
  )
}

export function ElderlyFormDialog(props: Props) {
  return (
    <PersistentDialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.elderly
              ? "Sửa thông tin người cao tuổi"
              : "Thêm người cao tuổi"}
          </DialogTitle>
        </DialogHeader>
        {props.open && (
          <ElderlyForm
            key={`${props.groupId}:${props.elderly?.id ?? "new"}`}
            {...props}
          />
        )}
      </DialogContent>
    </PersistentDialog>
  )
}
