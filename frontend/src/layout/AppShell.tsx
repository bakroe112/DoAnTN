"use client"

import { usePathname } from "next/navigation"
import Header from "@/src/layout/Header"
import Footer from "@/src/layout/Footer"
import AppSidebar from "@/src/layout/Sidebar"
import { SidebarInset, SidebarProvider } from "@/src/components/ui/sidebar"
import { MedicationReminders } from "@/src/components/notifications/MedicationReminders"
import { NotificationHistory } from "@/src/components/notifications/NotificationHistory"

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
      <NotificationHistory />
      <AppSidebar />
      <SidebarInset>
        <Header />
        <MedicationReminders />
        {children}
        <Footer />
      </SidebarInset>
    </SidebarProvider>
  )
}
