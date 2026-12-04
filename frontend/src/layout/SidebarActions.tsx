"use client"

import { useRouter } from "next/navigation"
import { useCommunity } from "@/lib/hooks/use-community"
import { openNotificationPanel } from "@/lib/notifications/panel"
import { disablePush } from "@/lib/notifications/push"
import { createClient } from "@/lib/supabase/browser"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import { Button } from "@/src/components/ui/button"
import { SidebarFooter } from "@/src/components/ui/sidebar"

export function SidebarActions({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter()
  const { user, isAdmin } = useCommunity()
  const showErrorToast = useErrorToast()

  async function handleSignOut() {
    try {
      if (user) await disablePush(user.id, true)
      const { error } = await createClient().auth.signOut()
      if (error) throw error
      onNavigate?.()
      router.push("/auth/signin")
    } catch {
      showErrorToast("Không thể đăng xuất", "Vui lòng thử lại.")
    }
  }

  return (
    <SidebarFooter className="gap-0.5 border-t border-sidebar-border px-3 py-2 group-data-[collapsible=icon]:hidden">
      {!isAdmin && (
        <Button
          variant="ghost"
          className="justify-start text-sidebar-foreground"
          onClick={() => {
            onNavigate?.()
            openNotificationPanel()
          }}
        >
          Thông báo
        </Button>
      )}
      <Button
        variant="ghost"
        className="justify-start text-sidebar-foreground"
        onClick={handleSignOut}
      >
        Đăng xuất
      </Button>
    </SidebarFooter>
  )
}
