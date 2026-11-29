"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { NavUser } from "./NavUser"
import { useCommunity } from "@/lib/hooks/use-community"
import { ADMIN_NAVIGATION, USER_NAVIGATION } from "./navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/src/components/ui/sidebar"
import { HugeiconsIcon } from "@hugeicons/react"
import { CaduceusIcon } from "@hugeicons/core-free-icons"

export default function AppSidebar() {
  const pathname = usePathname()
  const account = useCommunity()
  const navigation = account.isAdmin ? ADMIN_NAVIGATION : USER_NAVIGATION
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-2 p-3 group-data-[collapsible=icon]:justify-center">
        <Link
          href={account.homeHref}
          onClick={() => setOpenMobile(false)}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg group-data-[collapsible=icon]:hidden"
          aria-label={account.isAdmin ? "Trang quản trị ElderCare AI" : "Trang chủ ElderCare AI"}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-ink text-card">
            <HugeiconsIcon icon={CaduceusIcon} aria-hidden="true" className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">
            ElderCare AI
            {account.isAdmin && <span className="block text-xs font-medium text-muted-foreground">Admin</span>}
          </span>
        </Link>
        <SidebarTrigger className="hidden shrink-0 md:inline-flex" aria-label="Thu gọn hoặc mở menu điều hướng" />
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        {navigation.map(({ label, items }) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel className="font-semibold text-muted-foreground">{label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href === "/admin" && (pathname.startsWith("/admin/content/") || pathname === "/admin/new"))
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        tooltip={item.label}
                        aria-label={item.label}
                        isActive={active}
                        render={
                          <Link
                            href={item.href}
                            onClick={() => setOpenMobile(false)}
                            aria-current={active ? "page" : undefined}
                          />
                        }
                        className="h-10 rounded-lg data-[active=true]:bg-brand-soft data-[active=true]:text-brand-ink"
                      >
                        <HugeiconsIcon icon={item.icon} aria-hidden="true" strokeWidth={1.8} />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* User footer */}
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>

      {/* Drag rail to resize / collapse the sidebar */}
      <SidebarRail />
    </Sidebar>
  )
}
