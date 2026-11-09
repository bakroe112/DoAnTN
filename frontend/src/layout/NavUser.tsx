"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { disablePush } from "@/lib/notifications/push"
import { openNotificationPanel } from "@/lib/notifications/panel"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/src/components/ui/sidebar"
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
import {
  BadgeIcon,
  CreditCardIcon,
  Notification01Icon,
  Logout01Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function NavUser() {
  const { isMobile, setOpenMobile } = useSidebar()
  const router = useRouter()
  const { user, displayName, avatarUrl } = useCurrentProfile()
  const email = user?.email ?? ""
  const [signOutError, setSignOutError] = useState<string | null>(null)

  async function handleSignOut() {
    try {
      setSignOutError(null)
      if (user) await disablePush(user.id, true)
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      router.push("/auth/signin")
    } catch {
      setSignOutError("Không thể đăng xuất an toàn. Vui lòng thử lại.")
    }
  }

  return (
    <SidebarMenu>
      {signOutError && (
        <FeedbackMessage className="px-2 text-xs">
          {signOutError}
        </FeedbackMessage>
      )}
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              />
            }
          >
            <ProfileAvatar
              name={displayName}
              src={avatarUrl}
              className="h-8 w-8 rounded-lg"
            />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              <span className="truncate text-xs">{email}</span>
            </div>
            <HugeiconsIcon icon={UnfoldMoreIcon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <ProfileAvatar
                    name={displayName}
                    src={avatarUrl}
                    className="h-8 w-8 rounded-lg"
                  />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{displayName}</span>
                    <span className="truncate text-xs">{email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                render={<Link href="/account" />}
                onClick={() => setOpenMobile(false)}
              >
                <HugeiconsIcon icon={BadgeIcon} strokeWidth={1.5} />
                Account
              </DropdownMenuItem>
              <DropdownMenuItem>
                <HugeiconsIcon icon={CreditCardIcon} strokeWidth={1.5} />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setOpenMobile(false)
                  openNotificationPanel()
                }}
              >
                <HugeiconsIcon icon={Notification01Icon} strokeWidth={1.5} />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={handleSignOut}>
                <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.5} />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
