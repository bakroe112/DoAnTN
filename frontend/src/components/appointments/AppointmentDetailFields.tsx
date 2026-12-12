import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  appointmentDetailLabelLimit,
  appointmentDetailLimit,
  appointmentTextLimit,
  type AppointmentDetail,
  type AppointmentDraft,
} from "@/lib/appointments"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { IconButton } from "@/src/components/ui/icon-button"
import { Input } from "@/src/components/ui/input"

export type EditableAppointmentDetail = AppointmentDetail & { key: string }

export function AppointmentDetailFields({
  draft,
  details,
  onChange,
  onDetailsChange,
}: {
  draft: AppointmentDraft
  details: EditableAppointmentDetail[]
  onChange: (patch: Partial<AppointmentDraft>) => void
  onDetailsChange: (details: EditableAppointmentDetail[]) => void
}) {
  if (draft.kind === "medical_visit") {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tên bệnh viện">
          <Input
            required
            maxLength={appointmentTextLimit}
            value={draft.hospital_name ?? ""}
            onChange={(event) =>
              onChange({ hospital_name: event.target.value })
            }
          />
        </FormField>
        <FormField label="Tên bác sĩ">
          <Input
            required
            maxLength={appointmentTextLimit}
            value={draft.doctor_name ?? ""}
            onChange={(event) => onChange({ doctor_name: event.target.value })}
          />
        </FormField>
        <FormField label="Phòng (tùy chọn)" className="sm:col-span-2">
          <Input
            maxLength={appointmentTextLimit}
            value={draft.room ?? ""}
            onChange={(event) => onChange({ room: event.target.value })}
          />
        </FormField>
      </div>
    )
  }

  function changeDetail(key: string, patch: Partial<AppointmentDetail>) {
    onDetailsChange(
      details.map((detail) =>
        detail.key === key ? { ...detail, ...patch } : detail
      )
    )
  }

  return (
    <div className="space-y-4">
      <FormField label="Tên lịch hẹn">
        <Input
          required
          maxLength={appointmentTextLimit}
          value={draft.title ?? ""}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </FormField>
      <FormField label="Địa điểm (tùy chọn)">
        <Input
          maxLength={appointmentTextLimit}
          value={draft.location ?? ""}
          onChange={(event) => onChange({ location: event.target.value })}
        />
      </FormField>
      {details.map((detail, index) => (
        <div
          key={detail.key}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        >
          <FormField label="Tên thông tin" className="col-span-2 sm:col-span-1">
            <Input
              required
              maxLength={appointmentDetailLabelLimit}
              value={detail.label}
              onChange={(event) =>
                changeDetail(detail.key, { label: event.target.value })
              }
            />
          </FormField>
          <FormField label="Nội dung">
            <Input
              required
              maxLength={appointmentTextLimit}
              value={detail.value}
              onChange={(event) =>
                changeDetail(detail.key, { value: event.target.value })
              }
            />
          </FormField>
          <IconButton
            type="button"
            variant="ghost"
            icon={Delete02Icon}
            label={`Xóa thông tin ${index + 1}`}
            onClick={() =>
              onDetailsChange(details.filter((item) => item.key !== detail.key))
            }
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={details.length >= appointmentDetailLimit}
        onClick={() =>
          onDetailsChange([
            ...details,
            { key: crypto.randomUUID(), label: "", value: "" },
          ])
        }
      >
        <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
        Thêm thông tin
      </Button>
    </div>
  )
}
