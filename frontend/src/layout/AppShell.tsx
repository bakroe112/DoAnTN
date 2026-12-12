"use client"

import { useEffect, type CSSProperties, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AccountAccessProvider } from "@/lib/hooks/use-account-access"
import { useCommunity } from "@/lib/hooks/use-community"
import { workspaceRedirect } from "@/lib/auth/application-access"
import { GETTING_STARTED_METADATA } from "@/lib/auth/getting-started"
import { FirstRunGuide } from "@/src/components/getting-started/FirstRunGuide"
import { ChatMascot } from "@/src/layout/ChatMascot"
import Footer from "@/src/layout/Footer"
import AppSidebar from "@/src/layout/Sidebar"
import { SidebarInset, SidebarProvider } from "@/src/components/ui/sidebar"
import { AppNotifications } from "@/src/components/notifications/AppNotifications"
import { NotificationHistory } from "@/src/components/notifications/NotificationHistory"
import { ErrorToastProvider } from "@/src/components/notifications/error-toasts"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { useWorkspaceTransition } from "./use-workspace-transition"

//  Routes that should render without the sidebar.
const AUTH_PATH_PREFIX = "/auth"

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isStandalonePage =
    pathname === "/" || pathname.startsWith(AUTH_PATH_PREFIX) || pathname.startsWith("/invitation/")

  if (isStandalonePage) {
    return <>{children}</>
  }

  return (
    <AccountAccessProvider>
      <SidebarProvider className="relative" style={{ "--sidebar-width": "13rem", "--sidebar-width-icon": "3.75rem" } as CSSProperties}>
        <WorkspaceShell>{children}</WorkspaceShell>
      </SidebarProvider>
    </AccountAccessProvider>
  )
}

function WorkspaceShell({ children }: { children: ReactNode }) {
  const account = useCommunity()
  const pathname = usePathname()
  const router = useRouter()
  const { pageRef, transitionTo } = useWorkspaceTransition(pathname, account.loading, account.isAdmin)
  const destination =
    !account.user && !account.loading
      ? "/auth/signin"
      : account.identity
        ? workspaceRedirect(pathname, account.isAdmin)
        : null
  useEffect(() => {
    if (!account.loading && !account.error && destination) router.replace(destination)
  }, [account.loading, account.error, destination, router])
  if (account.loading && !account.hasDisplayIdentity) return <PageLoading />
  if (account.error)
    return (
      <div className="workspace">
        <LoadError
          message={account.error}
          retry={() => {
            account.refresh()
            account.refreshIdentity()
          }}
        />
      </div>
    )
  if (destination) return <PageLoading />
  const { user, role } = account
  return (
    <ErrorToastProvider>
      {!account.isAdmin && <NotificationHistory />}
      <AppSidebar transitionTo={transitionTo} />
      <SidebarInset className="min-w-0 bg-transparent">
        {!account.isAdmin && <AppNotifications />}
        <div ref={pageRef} className="workspace-page flex min-w-0 flex-1 flex-col">
          {account.loading ? <PageLoading /> : children}
        </div>
        <Footer />
      </SidebarInset>
      {!account.isAdmin && (
        <ChatMascot
          hidden={pathname === "/chat"}
          aboveSettings={pathname === "/account"}
          transitionTo={transitionTo}
        />
      )}
      {user?.user_metadata[GETTING_STARTED_METADATA] === "pending" &&
        (role === "owner" || role === "caregiver") && (
          <FirstRunGuide key={user.id} userId={user.id} role={role} />
        )}
    </ErrorToastProvider>
  )
}
