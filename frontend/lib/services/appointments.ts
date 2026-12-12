import {
  type Appointment,
  type AppointmentDraft,
  type AppointmentElder,
  validateAppointment,
} from "@/lib/appointments"
import { UserFacingError } from "@/lib/utils/error-message"
import { getServiceClient } from "./client"

const appointmentFields =
  "id,elderly_id,created_by,kind,scheduled_date,appointment_time,location,title,hospital_name,doctor_name,room,custom_fields"

async function loadAppointments() {
  const client = getServiceClient()
  const appointments: Appointment[] = []
  const pageSize = 250
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client
      .from("elderly_appointments")
      .select(appointmentFields)
      .order("scheduled_date")
      .order("appointment_time", { nullsFirst: false })
      .order("id")
      .range(offset, offset + pageSize - 1)
    if (error) throw error
    appointments.push(...(data as Appointment[]))
    if (data.length < pageSize) return appointments
  }
}

async function loadElders() {
  const client = getServiceClient()
  const elders: AppointmentElder[] = []
  const pageSize = 250
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client
      .from("elderly_profiles")
      .select("id,full_name,avatar_url,care_groups(name,owner_id)")
      .order("full_name")
      .order("id")
      .range(offset, offset + pageSize - 1)
    if (error) throw error
    elders.push(...(data as unknown as AppointmentElder[]))
    if (data.length < pageSize) return elders
  }
}

export async function getAppointmentWorkspace() {
  const [appointments, elders] = await Promise.all([
    loadAppointments(),
    loadElders(),
  ])
  return { appointments, elders }
}

async function clientForUser(userId: string) {
  const client = getServiceClient()
  const { data, error } = await client.auth.getUser()
  if (error) throw error
  if (data.user?.id !== userId)
    throw new UserFacingError("Tài khoản đã thay đổi. Vui lòng tải lại trang.")
  return client
}

export async function saveAppointment(
  userId: string,
  id: string | null,
  draft: AppointmentDraft
) {
  const { elderly_id, ...fields } = validateAppointment(draft)
  const client = await clientForUser(userId)
  const query = id
    ? client.from("elderly_appointments").update(fields).eq("id", id)
    : client.from("elderly_appointments").insert({ ...fields, elderly_id })
  const { data, error } = await query.select(appointmentFields).maybeSingle()
  if (error) throw error
  if (!data)
    throw new UserFacingError(
      "Lịch hẹn không còn khả dụng hoặc bạn không có quyền sửa."
    )
  return data as Appointment
}

export async function cancelAppointment(userId: string, id: string) {
  const client = await clientForUser(userId)
  const { data, error } = await client
    .from("elderly_appointments")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle()
  if (error) throw error
  if (!data)
    throw new UserFacingError(
      "Lịch hẹn không còn khả dụng hoặc bạn không có quyền hủy."
    )
}
