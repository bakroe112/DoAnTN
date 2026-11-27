"use client"

import { usePathname } from "next/navigation"
import Header from "@/src/layout/Header"
import Footer from "@/src/layout/Footer"
import AppSidebar from "@/src/layout/Sidebar"
import { SidebarInset, SidebarProvider } from "@/src/components/ui/sidebar"
import { AppNotifications } from "@/src/components/notifications/AppNotifications"
import { NotificationHistory } from "@/src/components/notifications/NotificationHistory"
import { ErrorToastProvider } from "@/src/components/notifications/error-toasts"

//  Routes that should render without the sidebar/header shell.
const AUTH_PATH_PREFIX = "/auth"

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage =
    pathname.startsWith(AUTH_PATH_PREFIX) || pathname.startsWith("/invitation/")

  if (isAuthPage) {
    return <>{children}</>
  }

  return (
    <SidebarProvider>
      <ErrorToastProvider>
        <NotificationHistory />
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <Header />
          <AppNotifications />
          {children}
          <Footer />
        </SidebarInset>
      </ErrorToastProvider>
    </SidebarProvider>
  )
}
