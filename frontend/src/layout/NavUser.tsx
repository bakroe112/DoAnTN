"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { useCommunity } from "@/lib/hooks/use-community"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { disablePush } from "@/lib/notifications/push"
import { openNotificationPanel } from "@/lib/notifications/panel"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/src/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HugeiconsIcon } from "@hugeicons/react"
import { BadgeIcon, CreditCardIcon, Notification01Icon, Logout01Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons"
import { useErrorToast } from "@/src/components/notifications/error-toasts"

export function NavUser() {
  const { isMobile, setOpenMobile } = useSidebar()
  const router = useRouter()
  const { user, displayName, avatarUrl, role, isAdmin } = useCommunity()
  const email = user?.email ?? ""
  const showErrorToast = useErrorToast()

  async function handleSignOut() {
    if (isMobile) setOpenMobile(false)
    try {
      if (user) await disablePush(user.id, true)
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      router.push("/auth/signin")
    } catch {
      showErrorToast("Không thể đăng xuất", "Vui lòng thử lại.")
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label="Menu tài khoản"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              />
            }
          >
            <ProfileAvatar name={displayName} src={avatarUrl} className="h-8 w-8 rounded-lg" />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              {isAdmin && <span className="text-xs font-semibold text-brand-ink">Admin</span>}
              <span className="text-meta truncate text-muted-foreground">{email}</span>
            </div>
            <HugeiconsIcon icon={UnfoldMoreIcon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="max-w-[calc(100vw-2rem)] min-w-56 rounded-xl border shadow-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <ProfileAvatar name={displayName} src={avatarUrl} className="h-8 w-8 rounded-lg" />
                  <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{displayName}</span>
                    {role && <AccountRoleBadge role={role} />}
                    <span className="text-meta truncate text-muted-foreground">{email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/account" />} onClick={() => setOpenMobile(false)}>
                <HugeiconsIcon icon={BadgeIcon} strokeWidth={1.5} />
                {isAdmin ? "Tài khoản admin" : "Tài khoản"}
              </DropdownMenuItem>
              {!isAdmin && (
                <DropdownMenuItem>
                  <HugeiconsIcon icon={CreditCardIcon} strokeWidth={1.5} />
                  Thanh toán
                </DropdownMenuItem>
              )}
              {!isAdmin && (
                <DropdownMenuItem
                  onClick={() => {
                    setOpenMobile(false)
                    openNotificationPanel()
                  }}
                >
                  <HugeiconsIcon icon={Notification01Icon} strokeWidth={1.5} />
                  Thông báo
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={handleSignOut}>
                <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.5} />
                Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
