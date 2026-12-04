"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { BadgeIcon, CreditCardIcon, Logout01Icon, Notification01Icon, UserCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useCommunity } from "@/lib/hooks/use-community"
import { openNotificationPanel } from "@/lib/notifications/panel"
import { disablePush } from "@/lib/notifications/push"
import { createClient } from "@/lib/supabase/browser"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import { Button } from "@/src/components/ui/button"

export function NavUser() {
  const router = useRouter()
  const { user, displayName, avatarUrl, role, isAdmin } = useCommunity()
  const showErrorToast = useErrorToast()

  async function handleSignOut() {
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
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" className="size-10 text-brand-ink" aria-label="Menu tài khoản" />}
      >
        <HugeiconsIcon icon={UserCircleIcon} aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-64 max-w-[calc(100vw-2rem)] rounded-xl border shadow-lg"
        side="bottom"
        align="end"
        sideOffset={6}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              <ProfileAvatar name={displayName} src={avatarUrl} className="size-8 shrink-0 rounded-lg" />
              <div className="grid min-w-0 flex-1 gap-1 text-left leading-tight">
                <span className="truncate font-semibold">{displayName}</span>
                {role && <AccountRoleBadge role={role} />}
                <span className="text-meta truncate text-muted-foreground">{user?.email}</span>
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/account" />}>
            <HugeiconsIcon icon={BadgeIcon} strokeWidth={1.5} />
            {isAdmin ? "Tài khoản admin" : "Tài khoản"}
          </DropdownMenuItem>
          {!isAdmin && (
            <>
              <DropdownMenuItem render={<Link href="/billing-payroll" />}>
                <HugeiconsIcon icon={CreditCardIcon} strokeWidth={1.5} />
                Thanh toán
              </DropdownMenuItem>
              <DropdownMenuItem onClick={openNotificationPanel}>
                <HugeiconsIcon icon={Notification01Icon} strokeWidth={1.5} />
                Thông báo
              </DropdownMenuItem>
            </>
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
  )
}
