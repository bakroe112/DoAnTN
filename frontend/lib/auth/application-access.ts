import type { AccountRole } from "../types/caregiver"

export type ApplicationRole = AccountRole | "admin"
export const DASHBOARD_PATH = "/dashboard"
export const ADMIN_DASHBOARD_PATH = "/admin"
export const ADMIN_PAGES = {
  content: "/admin/content",
  accounts: "/admin/accounts",
  reports: "/admin/reports",
  messages: "/admin/messages",
  support: "/admin/support",
} as const
export type AdminTab = Exclude<keyof typeof ADMIN_PAGES, "messages">

export function applicationRole(isAdmin: boolean, accountRole?: AccountRole): ApplicationRole | null {
  return isAdmin ? "admin" : (accountRole ?? null)
}

//  The server and client use the same workspace boundaries.
export function workspaceRedirect(pathname: string, isAdmin: boolean): string | null {
  if (pathname === "/account") return null
  const adminPath = pathname === "/admin" || pathname.startsWith("/admin/")
  if (!isAdmin) return adminPath ? DASHBOARD_PATH : null
  if (adminPath) return null
  const legacyDetail = pathname.match(/^\/community\/([0-9a-f-]{36})$/i)
  return legacyDetail ? `${ADMIN_PAGES.content}/${legacyDetail[1]}` : ADMIN_DASHBOARD_PATH
}

export function workspaceApiAllowed(pathname: string, isAdmin: boolean): boolean {
  const adminApi = pathname === "/api/admin" || pathname.startsWith("/api/admin/")
  return isAdmin === adminApi
}
