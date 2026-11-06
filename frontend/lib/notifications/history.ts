import { createClient } from "@/lib/supabase/browser"

export interface MedicationNotification {
  id: string
  title: string
  body: string
  url: string
  scheduled_time: string
  created_at: string
  read_at: string | null
}

export async function getNotificationHistory(userId: string) {
  const { data, error } = await createClient()
    .from("medication_notifications")
    .select("id,title,body,url,scheduled_time,created_at,read_at")
    .eq("user_id", userId)
    .order("scheduled_time", { ascending: false })
    .order("id", { ascending: false })
    .limit(50)
  if (error) throw error
  return data as MedicationNotification[]
}

export async function markNotificationsRead(userId: string, id?: string) {
  const readAt = new Date().toISOString()
  let query = createClient()
    .from("medication_notifications")
    .update({ read_at: readAt })
    .eq("user_id", userId)
    .is("read_at", null)
  if (id) query = query.eq("id", id)
  const { error } = await query
  if (error) throw error
  return readAt
}
