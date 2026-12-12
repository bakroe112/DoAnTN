import { UserFacingError } from "@/lib/utils/error-message"

export const appointmentKinds = {
  medical_visit: "Khám bác sĩ",
  other: "Khác",
} as const

export type AppointmentKind = keyof typeof appointmentKinds

export type AppointmentDetail = { label: string; value: string }
export const appointmentDetailLimit = 10
export const appointmentTextLimit = 200
export const appointmentDetailLabelLimit = 80

export type AppointmentElder = {
  id: string
  full_name: string
  avatar_url: string | null
  care_groups: { name: string; owner_id: string } | null
}

export type AppointmentFields = {
  kind: AppointmentKind
  scheduled_date: string
  appointment_time: string | null
  location: string | null
  title: string | null
  hospital_name: string | null
  doctor_name: string | null
  room: string | null
  custom_fields: AppointmentDetail[]
}

export type Appointment = AppointmentFields & {
  id: string
  elderly_id: string
  created_by: string | null
}

export type AppointmentDraft = AppointmentFields & { elderly_id: string }

export function appointmentTitle(
  appointment: Pick<Appointment, "kind" | "title">
) {
  return appointment.kind === "other" && appointment.title
    ? appointment.title
    : appointmentKinds[appointment.kind]
}

function appointmentText(
  value: string | null,
  label: string,
  max = appointmentTextLimit
) {
  const text = value?.trim() || null
  if (text && Array.from(text).length > max)
    throw new UserFacingError(`${label} cần tối đa ${max} ký tự.`)
  return text
}

export function validateAppointment(draft: AppointmentDraft): AppointmentDraft {
  if (!isAppointmentId(draft.elderly_id))
    throw new UserFacingError("Vui lòng chọn người cao tuổi.")
  if (!Object.hasOwn(appointmentKinds, draft.kind))
    throw new UserFacingError("Vui lòng chọn loại lịch hẹn.")
  const date = new Date(`${draft.scheduled_date}T00:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(draft.scheduled_date) ||
    draft.scheduled_date < "0001-01-01" ||
    Number.isNaN(+date) ||
    date.toISOString().slice(0, 10) !== draft.scheduled_date
  )
    throw new UserFacingError("Vui lòng chọn ngày hẹn hợp lệ.")
  if (
    draft.appointment_time &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.appointment_time)
  )
    throw new UserFacingError("Giờ hẹn không hợp lệ.")
  const medical = draft.kind === "medical_visit"
  const title = medical ? null : appointmentText(draft.title, "Tên lịch hẹn")
  const hospital = medical
    ? appointmentText(draft.hospital_name, "Tên bệnh viện")
    : null
  const doctor = medical
    ? appointmentText(draft.doctor_name, "Tên bác sĩ")
    : null
  if (medical && (!hospital || !doctor))
    throw new UserFacingError("Vui lòng nhập tên bệnh viện và tên bác sĩ.")
  if (!medical && !title)
    throw new UserFacingError("Vui lòng nhập tên lịch hẹn.")

  const details = medical ? [] : draft.custom_fields
  if (details.length > appointmentDetailLimit)
    throw new UserFacingError(
      `Chỉ có thể thêm tối đa ${appointmentDetailLimit} thông tin.`
    )
  const customFields = details.map((field) => {
    const label = appointmentText(
      field.label,
      "Tên thông tin",
      appointmentDetailLabelLimit
    )
    const value = appointmentText(field.value, "Nội dung")
    if (!label || !value)
      throw new UserFacingError(
        "Vui lòng điền nội dung cho thông tin đã thêm hoặc xóa mục đó."
      )
    return { label, value }
  })
  return {
    ...draft,
    appointment_time: draft.appointment_time || null,
    location: appointmentText(draft.location, "Địa điểm"),
    title,
    hospital_name: hospital,
    doctor_name: doctor,
    room: medical ? appointmentText(draft.room, "Phòng") : null,
    custom_fields: customFields,
  }
}

export function isAppointmentId(value: string | null): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
  )
}

export function appointmentSearchText(value: string) {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(/đ/g, "d")
    .trim()
}

export function formatAppointmentDate(date: string) {
  return date.split("-").reverse().join("/")
}
