"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useCommunity } from "@/lib/hooks/use-community"
import { openNotificationPanel } from "@/lib/notifications/panel"
import { disablePush } from "@/lib/notifications/push"
import { createClient } from "@/lib/supabase/browser"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import { Button } from "@/src/components/ui/button"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { SidebarFooter } from "@/src/components/ui/sidebar"

const sidebarActionClass = "justify-start text-sidebar-foreground hover:bg-transparent hover:text-sidebar-accent-foreground dark:hover:bg-transparent"

export function SidebarActions({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter()
  const { user, isAdmin } = useCommunity()
  const showErrorToast = useErrorToast()
  const [signingOut, setSigningOut] = useState(false)
  const [navigating, startNavigation] = useTransition()
  const pending = signingOut || navigating

  async function handleSignOut() {
    if (pending) return
    setSigningOut(true)
    try {
      if (user) await disablePush(user.id, true)
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      onNavigate?.()
      startNavigation(() => router.push("/auth/signin"))
    } catch {
      showErrorToast("Không thể đăng xuất", "Vui lòng thử lại.")
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <SidebarFooter className="gap-0.5 border-t border-sidebar-border px-3 py-2 group-data-[collapsible=icon]:hidden">
      {!isAdmin && (
        <Button
          variant="ghost"
          className={sidebarActionClass}
          onClick={() => {
            onNavigate?.()
            openNotificationPanel()
          }}
        >
          Thông báo
        </Button>
      )}
      <LoadingButton
        variant="ghost"
        className={sidebarActionClass}
        onClick={handleSignOut}
        pendingLabel={pending ? "Đang đăng xuất" : undefined}
      >
        Đăng xuất
      </LoadingButton>
    </SidebarFooter>
  )
}
