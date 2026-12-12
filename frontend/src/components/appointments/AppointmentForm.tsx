"use client"

import { useState, type SubmitEvent } from "react"
import {
  appointmentKinds,
  validateAppointment,
  type Appointment,
  type AppointmentDraft,
  type AppointmentElder,
  type AppointmentKind,
} from "@/lib/appointments"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { DialogActions } from "@/src/components/ui/form-actions"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { AppointmentElderPicker } from "./AppointmentElderPicker"
import {
  AppointmentDetailFields,
  type EditableAppointmentDetail,
} from "./AppointmentDetailFields"

export function AppointmentForm({
  appointment,
  elders,
  date,
  time,
  busy,
  error,
  onClose,
  onSave,
}: {
  appointment: Appointment | null
  elders: AppointmentElder[]
  date: string
  time: string | null
  busy: boolean
  error: string | null
  onClose: () => void
  onSave: (draft: AppointmentDraft) => Promise<void>
}) {
  const [draft, setDraft] = useState<AppointmentDraft>(() => ({
    elderly_id: appointment?.elderly_id ?? "",
    kind: appointment?.kind ?? "medical_visit",
    scheduled_date: appointment?.scheduled_date ?? date,
    appointment_time: appointment
      ? (appointment.appointment_time?.slice(0, 5) ?? null)
      : time,
    location: appointment?.location ?? null,
    title: appointment?.title ?? null,
    hospital_name: appointment?.hospital_name ?? null,
    doctor_name: appointment?.doctor_name ?? null,
    room: appointment?.room ?? null,
    custom_fields: appointment?.custom_fields ?? [],
  }))
  const [details, setDetails] = useState<EditableAppointmentDetail[]>(() =>
    draft.custom_fields.map((field, index) => ({
      ...field,
      key: String(index),
    }))
  )
  const [validation, setValidation] = useState<string | null>(null)

  function change(patch: Partial<AppointmentDraft>) {
    setDraft((current) => ({ ...current, ...patch }))
    setValidation(null)
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    try {
      const payload = validateAppointment({
        ...draft,
        location:
          draft.kind === "medical_visit"
            ? appointment?.kind === "medical_visit"
              ? appointment.location
              : null
            : draft.location,
        custom_fields: details,
      })
      if (!elders.some((elder) => elder.id === payload.elderly_id))
        throw new UserFacingError("Hồ sơ người cao tuổi không còn khả dụng.")
      await onSave(payload)
    } catch (cause) {
      setValidation(errorMessage(cause, "Thông tin lịch hẹn không hợp lệ."))
    }
  }

  return (
    <PersistentDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {appointment ? "Sửa lịch hẹn" : "Thêm lịch hẹn"}
          </DialogTitle>
          <DialogDescription>
            Nhắc từ 08:00 ngày hôm trước theo giờ Việt Nam.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Người cao tuổi</p>
              <AppointmentElderPicker
                elders={elders}
                value={draft.elderly_id}
                locked={!!appointment}
                onChange={(elderly_id) => change({ elderly_id })}
              />
            </div>
            <FormField label="Loại lịch hẹn">
              <NativeSelect
                value={draft.kind}
                onChange={(event) =>
                  change({ kind: event.target.value as AppointmentKind })
                }
              >
                {Object.entries(appointmentKinds).map(([kind, label]) => (
                  <option key={kind} value={kind}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Ngày hẹn">
                <Input
                  type="date"
                  value={draft.scheduled_date}
                  required
                  min="0001-01-01"
                  max="9999-12-31"
                  onChange={(event) =>
                    change({ scheduled_date: event.target.value })
                  }
                />
              </FormField>
              <FormField label="Giờ hẹn (tùy chọn)">
                <Input
                  type="time"
                  value={draft.appointment_time ?? ""}
                  onChange={(event) =>
                    change({ appointment_time: event.target.value || null })
                  }
                />
              </FormField>
            </div>
            <AppointmentDetailFields
              draft={draft}
              details={details}
              onChange={change}
              onDetailsChange={(next) => {
                setDetails(next)
                setValidation(null)
              }}
            />
          </fieldset>
          <FeedbackMessage>{validation || error}</FeedbackMessage>
          <DialogActions
            busy={busy}
            confirmLabel="Lưu lịch hẹn"
            onCancel={onClose}
          />
        </form>
      </DialogContent>
    </PersistentDialog>
  )
}
