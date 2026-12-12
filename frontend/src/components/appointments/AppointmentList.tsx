import { useState } from "react"
import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import {
  appointmentTitle,
  formatAppointmentDate,
  type Appointment,
  type AppointmentElder,
} from "@/lib/appointments"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
import { IconButton } from "@/src/components/ui/icon-button"
import { EmptyState } from "@/src/components/ui/resource-state"

export type AppointmentRowActions = {
  userId: string
  disabled: boolean
  onEdit: (item: Appointment) => void
  onCancel: (item: Appointment) => void
}

type RowProps = AppointmentRowActions & {
  appointment: Appointment
  elder: AppointmentElder
}

export function AppointmentRow({
  appointment,
  elder,
  userId,
  disabled,
  onEdit,
  onCancel,
}: RowProps) {
  const label = appointmentTitle(appointment)
  const details = [
    { label: "Bệnh viện", value: appointment.hospital_name },
    { label: "Bác sĩ", value: appointment.doctor_name },
    { label: "Phòng", value: appointment.room },
    { label: "Địa điểm", value: appointment.location },
    ...appointment.custom_fields,
  ].filter((item) => item.value)
  const canManage =
    appointment.created_by === userId || elder.care_groups?.owner_id === userId
  return (
    <article className="flex flex-wrap items-center gap-3 rounded-card border bg-card p-3 sm:p-4">
      <span aria-hidden="true">
        <ProfileAvatar
          name={elder.full_name}
          src={elder.avatar_url ?? undefined}
          className="size-10"
        />
      </span>
      <div className="min-w-0 flex-1 basis-36 space-y-1 wrap-anywhere">
        <p className="font-semibold">{elder.full_name}</p>
        {elder.care_groups && (
          <p className="text-xs text-muted-foreground">
            {elder.care_groups.name}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
        <Badge
          variant="secondary"
          className="max-w-full wrap-anywhere whitespace-normal"
        >
          {label}
        </Badge>
        <time dateTime={appointment.scheduled_date}>
          {formatAppointmentDate(appointment.scheduled_date)}
          {appointment.appointment_time &&
            ` · ${appointment.appointment_time.slice(0, 5)}`}
        </time>
      </div>
      {canManage && (
        <div className="ml-auto flex shrink-0 gap-1">
          <IconButton
            icon={PencilEdit02Icon}
            variant="ghost"
            label={`Sửa lịch hẹn của ${elder.full_name}`}
            disabled={disabled}
            onClick={() => onEdit(appointment)}
          />
          <IconButton
            icon={Delete02Icon}
            variant="ghost"
            label={`Hủy lịch hẹn của ${elder.full_name}`}
            disabled={disabled}
            onClick={() => onCancel(appointment)}
          />
        </div>
      )}
      {details.length > 0 && (
        <dl className="grid w-full min-w-0 gap-2 border-t pt-3 text-sm sm:grid-cols-2">
          {details.map(({ label, value }, index) => (
            <div key={`${index}:${label}`} className="min-w-0 wrap-anywhere">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  )
}

export function AppointmentList({
  items,
  elders,
  empty,
  ...rowProps
}: AppointmentRowActions & {
  items: Appointment[]
  elders: Map<string, AppointmentElder>
  empty: string
}) {
  const [limit, setLimit] = useState(20)
  if (!items.length) return <EmptyState description={empty} />

  return (
    <>
      <ul className="space-y-2">
        {items.slice(0, limit).map((appointment) => {
          const elder = elders.get(appointment.elderly_id)
          return (
            elder && (
              <li key={appointment.id}>
                <AppointmentRow
                  appointment={appointment}
                  elder={elder}
                  {...rowProps}
                />
              </li>
            )
          )
        })}
      </ul>
      {items.length > limit && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setLimit(limit + 20)}
        >
          Xem thêm
        </Button>
      )}
    </>
  )
}
