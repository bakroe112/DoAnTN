"use client"

import { Settings01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useRouter } from "next/navigation"
import { useNotificationHistory } from "@/lib/hooks/use-notification-history"
import { safeRedirect } from "@/lib/auth/redirect"
import type { AppNotification } from "@/lib/notifications/history"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/src/components/ui/sheet"
import { NotificationHistoryList } from "./NotificationHistoryList"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function NotificationHistoryPanel({
  userId,
  open,
  onOpenChange,
}: {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const history = useNotificationHistory(userId, open)
  const unread = history.items.filter((item) => !item.read_at).length

  async function select(item: AppNotification) {
    if (!item.read_at && !(await history.markRead(item))) return
    onOpenChange(false)
    const href = safeRedirect(item.url)
    if (item.kind === "appointment" && window.location.pathname === "/todos") {
      window.history.pushState(null, "", href)
    } else {
      router.push(href)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b px-5 pr-14">
          <SheetTitle>Lịch sử thông báo</SheetTitle>
        </SheetHeader>
        <div className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            {!history.loading && (unread ? `${unread} chưa đọc` : "Bạn đã đọc tất cả")}
          </span>
          <IconButton
            variant="ghost"
            disabled={!unread || history.busy || history.loading}
            onClick={() => void history.markRead()}
            icon={Tick02Icon}
            label="Đánh dấu thông báo đã đọc"
          />
        </div>
        <FeedbackMessage className="px-5 pb-3">
          {history.actionError}
        </FeedbackMessage>
        <NotificationHistoryList
          {...history}
          onRetry={history.refresh}
          onSelect={(item) => void select(item)}
        />
        <SheetFooter className="gap-3 border-t px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Hiển thị tối đa 50 thông báo gần nhất.
          </p>
          <IconButton
            variant="outline"
            onClick={() => {
              onOpenChange(false)
              if (window.location.pathname === "/account") {
                window.location.hash = "notification-settings"
              } else {
                router.push("/account#notification-settings", { scroll: false })
              }
            }}
            className="self-start"
            icon={Settings01Icon}
            label="Cài đặt thông báo"
          />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
