"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { NavUser } from "./NavUser"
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
import {
  CctvCameraIcon,
  Chat01Icon,
  BotIcon,
  DashboardSquare01Icon,
  CaduceusIcon,
  Medicine02Icon,
  UserMultipleIcon,
  UserGroupIcon,
  CheckListIcon,
  Invoice01Icon,
} from "@hugeicons/core-free-icons"

const navigation = [
  {
    label: "Theo dõi chăm sóc",
    items: [
      { label: "Tổng quan", icon: DashboardSquare01Icon, href: "/" },
      { label: "Công việc", icon: CheckListIcon, href: "/todos" },
      { label: "Người cao tuổi", icon: UserMultipleIcon, href: "/elderly" },
      { label: "Quản lý thuốc", icon: Medicine02Icon, href: "/medications" },
      { label: "Camera", icon: CctvCameraIcon, href: "/camera-check" },
    ],
  },
  {
    label: "Nhóm và trao đổi",
    items: [
      { label: "Nhóm chăm sóc", icon: UserGroupIcon, href: "/care-group" },
      { label: "Tin nhắn", icon: Chat01Icon, href: "/messages" },
      { label: "Chatbot", icon: BotIcon, href: "/chat" },
      { label: "Thanh toán", icon: Invoice01Icon, href: "/billing-payroll" },
    ],
  },
]

export default function AppSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-2 p-3 group-data-[collapsible=icon]:justify-center">
        <Link
          href="/"
          onClick={() => setOpenMobile(false)}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg group-data-[collapsible=icon]:hidden"
          aria-label="Trang chủ ElderCare AI"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-ink text-card">
            <HugeiconsIcon
              icon={CaduceusIcon}
              aria-hidden="true"
              className="size-5"
            />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">
            ElderCare AI
          </span>
        </Link>
        <SidebarTrigger
          className="hidden shrink-0 md:inline-flex"
          aria-label="Thu gọn hoặc mở menu điều hướng"
        />
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        {navigation.map(({ label, items }) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel className="font-semibold text-muted-foreground">
              {label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((item) => {
                  const active = pathname === item.href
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
                        <HugeiconsIcon
                          icon={item.icon}
                          aria-hidden="true"
                          strokeWidth={1.8}
                        />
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
