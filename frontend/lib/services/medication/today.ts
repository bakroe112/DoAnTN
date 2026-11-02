// Lấy danh sách liều thuốc cần uống hôm nay, kèm trạng thái log nếu đã có

import type { Medication, MedicationLog, MedicationStatus } from "@/lib/types/medication"
import { getServiceClient } from "../client"
import { attachSchedules } from "./schedules"

// Map từ getDay() (0=Sun, 1=Mon,...) sang tên ngày trong schedules
const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const

export interface ScheduledDose {
  medication_id: string
  medication_name: string
  dosage: string
  instructions: string
  scheduled_time: string   // ISO datetime của liều hôm nay
  schedule_id: string
  time: string             // HH:mm
  log: MedicationLog | null // null = chưa có log (PENDING)
  status: MedicationStatus  // derived: từ log nếu có, ngược lại PENDING
}

/**
 * Trả về tất cả liều thuốc được lên lịch cho hôm nay,
 * kèm log tương ứng nếu user đã tương tác (TAKEN/SKIPPED/MISSED).
 * Liều chưa có log → status = "PENDING".
 */
export async function getTodayScheduledDoses(): Promise<ScheduledDose[]> {
  const supabase = getServiceClient()

  const now = new Date()
  const todayName = DAY_NAMES[now.getDay()]

  // Lấy tất cả thuốc + schedules của user
  const { data: rawMeds, error: medError } = await supabase
    .from("medications")
    .select("*")
    .order("created_at", { ascending: false })

  if (medError) throw medError
  if (!rawMeds || rawMeds.length === 0) return []

  const meds: Medication[] = await attachSchedules(supabase, rawMeds)

  // Gom tất cả scheduled_time của hôm nay (ISO string)
  const doses: Array<{ med: Medication; scheduleId: string; time: string; scheduledTime: string }> = []

  for (const med of meds) {
    for (const sched of med.schedules) {
      if (!sched.days.includes(todayName)) continue

      // Ghép ngày hôm nay với giờ trong lịch → ISO datetime
      const [hours, minutes] = sched.time.split(":").map(Number)
      const scheduledDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        hours,
        minutes,
        0,
        0
      )

      doses.push({
        med,
        scheduleId: sched.id,
        time: sched.time,
        scheduledTime: scheduledDate.toISOString(),
      })
    }
  }

  if (doses.length === 0) return []

  // Lấy logs của hôm nay để map vào từng liều
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()

  const medIds = [...new Set(doses.map((d) => d.med.id))]

  const { data: logs, error: logError } = await supabase
    .from("medication_logs")
    .select("*")
    .in("medication_id", medIds)
    .gte("scheduled_time", startOfDay)
    .lt("scheduled_time", endOfDay)

  if (logError) throw logError

  // Map log vào từng liều theo medication_id + scheduled_time (so sánh HH:mm)
  return doses.map(({ med, scheduleId, time, scheduledTime }) => {
    const matchedLog =
      (logs ?? []).find(
        (l) =>
          l.medication_id === med.id &&
          new Date(l.scheduled_time).getHours() === parseInt(time.split(":")[0]) &&
          new Date(l.scheduled_time).getMinutes() === parseInt(time.split(":")[1])
      ) ?? null

    return {
      medication_id: med.id,
      medication_name: med.name,
      dosage: med.dosage,
      instructions: med.instructions,
      scheduled_time: scheduledTime,
      schedule_id: scheduleId,
      time,
      log: matchedLog,
      status: (matchedLog?.status ?? "PENDING") as MedicationStatus,
    }
  })
}

/**
 * Lấy doses hôm nay, sắp xếp theo giờ tăng dần.
 */
export async function getTodayScheduledDosesSorted(): Promise<ScheduledDose[]> {
  const doses = await getTodayScheduledDoses()
  return doses.sort((a, b) => a.time.localeCompare(b.time))
}
