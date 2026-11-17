"use client"

//  AppSidebar - primary navigation sidebar for ElderCare AI.
//
//  Uses the shadcn/ui Sidebar primitive with HugeIcons (project-standard icon library).
//  Nav items are intentionally unlinked until their respective pages are implemented.
//
//  Keyboard shortcut: Ctrl/Cmd + B toggles the sidebar (wired up inside SidebarProvider).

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

//  Navigation items
const navItems = [
  {
    label: "Dashboard",
    icon: DashboardSquare01Icon,
    href: "/",
  },
  {
    label: "Todo List",
    icon: CheckListIcon,
    href: "/todos",
  },
  {
    label: "Elderly",
    icon: UserMultipleIcon,
    href: "/elderly",
  },
  {
    label: "Care Group",
    icon: UserGroupIcon,
    href: "/care-group",
  },
  {
    label: "Message",
    icon: Chat01Icon,
    href: "/messages",
  },
  {
    label: "Chatbot",
    icon: BotIcon,
    href: "/chat",
  },
  {
    label: "Medications",
    icon: Medicine02Icon,
    href: "/medications",
  },
  {
    label: "Billing and Payroll",
    icon: Invoice01Icon,
    href: "/billing-payroll",
  },
  {
    label: "Camera Check",
    icon: CctvCameraIcon,
    href: "/camera-check",
  },
]

export default function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      {/* Brand header - shows app name when expanded, collapses to a dot when icon-only */}
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 py-1 group-data-[collapsible=icon]:hidden">
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <HugeiconsIcon icon={CaduceusIcon} className="size-4" />
          </div>
          <span
            className="text-status font-semibold tracking-tight text-sidebar-primary"
            aria-label="ElderCare AI"
          >
            ElderCare AI
          </span>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    tooltip={item.label}
                    aria-label={item.label}
                    render={<a href={item.href} />}
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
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
