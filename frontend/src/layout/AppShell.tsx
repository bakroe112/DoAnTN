"use client"

import { useEffect, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AccountAccessProvider } from "@/lib/hooks/use-account-access"
import { useCommunity } from "@/lib/hooks/use-community"
import { workspaceRedirect } from "@/lib/auth/application-access"
import Header from "@/src/layout/Header"
import Footer from "@/src/layout/Footer"
import AppSidebar from "@/src/layout/Sidebar"
import { SidebarInset, SidebarProvider } from "@/src/components/ui/sidebar"
import { AppNotifications } from "@/src/components/notifications/AppNotifications"
import { NotificationHistory } from "@/src/components/notifications/NotificationHistory"
import { ErrorToastProvider } from "@/src/components/notifications/error-toasts"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"

//  Routes that should render without the sidebar/header shell.
const AUTH_PATH_PREFIX = "/auth"

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = pathname.startsWith(AUTH_PATH_PREFIX) || pathname.startsWith("/invitation/")

  if (isAuthPage) {
    return <>{children}</>
  }

  return (
    <AccountAccessProvider>
      <SidebarProvider>
        <WorkspaceShell>{children}</WorkspaceShell>
      </SidebarProvider>
    </AccountAccessProvider>
  )
}

function WorkspaceShell({ children }: { children: ReactNode }) {
  const account = useCommunity()
  const pathname = usePathname()
  const router = useRouter()
  const destination =
    !account.user && !account.loading
      ? "/auth/signin"
      : account.identity
        ? workspaceRedirect(pathname, account.isAdmin)
        : null
  useEffect(() => {
    if (!account.loading && !account.error && destination) router.replace(destination)
  }, [account.loading, account.error, destination, router])
  if (account.loading) return <PageLoading />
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
  return (
    <ErrorToastProvider>
      {!account.isAdmin && <NotificationHistory />}
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Header />
        {!account.isAdmin && <AppNotifications />}
        {children}
        <Footer />
      </SidebarInset>
    </ErrorToastProvider>
  )
}
