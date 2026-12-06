"use client"

import { useRouter } from "next/navigation"
import { Mail01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { ActionError } from "./CommunityShared"

export function ContactButton({ entryId, compact = false }: { entryId: string; compact?: boolean }) {
  const router = useRouter()
  const action = useCommunityAction()
  return (
    <div className="min-w-0">
      <LoadingButton
        variant={compact ? "ghost" : "default"}
        size={compact ? "lg" : "default"}
        className={compact ? "max-w-full rounded-full px-2 whitespace-normal text-muted-foreground hover:text-brand-ink" : undefined}
        pendingLabel={action.busy ? "Đang mở cuộc trò chuyện" : undefined}
        onClick={() =>
          action.run(async () => {
            const result = await communityWrite("open_chat", { id: entryId })
            router.push(`/messages/direct/${result.id}`)
          })
        }
      >
        {compact && <HugeiconsIcon icon={Mail01Icon} aria-hidden="true" />}
        Nhắn tin trao đổi
      </LoadingButton>
      <ActionError error={action.error} />
    </div>
  )
}
