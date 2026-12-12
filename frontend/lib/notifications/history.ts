import { createClient } from "@/lib/supabase/browser"

export type NotificationKind = "medication" | "appointment"

export interface AppNotification {
  id: string
  kind: NotificationKind
  title: string
  body: string
  url: string
  scheduled_time: string
  created_at: string
  read_at: string | null
}

const sources = {
  medication: "medication_notifications",
  appointment: "appointment_notifications",
} as const

async function getHistorySource(
  userId: string,
  kind: NotificationKind
): Promise<AppNotification[]> {
  const { data, error } = await createClient()
    .from(sources[kind])
    .select("id,title,body,url,scheduled_time,created_at,read_at")
    .eq("user_id", userId)
    .order("scheduled_time", { ascending: false })
    .order("id", { ascending: false })
    .limit(50)
  if (error) throw error
  return data.map((item) => ({ ...item, kind }))
}

export async function getNotificationHistory(userId: string) {
  const history = await Promise.all([
    getHistorySource(userId, "medication"),
    getHistorySource(userId, "appointment"),
  ])
  return history
    .flat()
    .sort(
      (a, b) =>
        Date.parse(b.scheduled_time) - Date.parse(a.scheduled_time) ||
        b.id.localeCompare(a.id)
    )
    .slice(0, 50)
}

export async function markNotificationsRead(
  userId: string,
  item?: Pick<AppNotification, "id" | "kind">
) {
  const readAt = new Date().toISOString()
  const client = createClient()
  const kinds: NotificationKind[] = item
    ? [item.kind]
    : ["medication", "appointment"]
  const results = await Promise.all(
    kinds.map(async (kind) => {
      const query = client
        .from(sources[kind])
        .update({ read_at: readAt })
        .eq("user_id", userId)
        .is("read_at", null)
      return item ? query.eq("id", item.id) : query
    })
  )
  const error = results.find((result) => result.error)?.error
  if (error) throw error
  return readAt
}
