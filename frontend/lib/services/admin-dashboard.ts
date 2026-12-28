import { getServiceClient } from "./client"

type RegistrationDay = { day: string; count: number }

export interface AdminDashboardSnapshot {
  snapshot_at: string
  accounts: {
    total: number
    locked: number
    admin: number
    owner: number
    caregiver: number
  }
  registrations: [RegistrationDay, ...RegistrationDay[]]
  pending_entries: number
  pending_reports: number
  oldest_reports: {
    id: string
    target_kind: "entry" | "comment" | "account" | "review"
    created_at: string
    reason: string
  }[]
  support_received: number
}

export type DashboardPeriod = 7 | 30

export async function loadAdminDashboard(
  key: string
): Promise<AdminDashboardSnapshot> {
  const period = Number(key)
  const { data, error } = await getServiceClient().rpc("admin_dashboard", {
    period_days: period,
  })
  if (error) throw error
  if (
    !data ||
    !Array.isArray(data.registrations) ||
    data.registrations.length !== period ||
    !Array.isArray(data.oldest_reports) ||
    !data.accounts
  ) {
    throw new Error("Invalid admin dashboard response")
  }

  return data
}
