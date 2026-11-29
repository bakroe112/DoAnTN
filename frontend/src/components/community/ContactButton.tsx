"use client"

import { useRouter } from "next/navigation"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import { ActionError } from "./CommunityShared"

export function ContactButton({ entryId }: { entryId: string }) {
  const router = useRouter()
  const action = useCommunityAction()
  return (
    <div>
      <Button
        disabled={action.busy}
        onClick={() =>
          action.run(async () => {
            const result = await communityWrite("open_chat", { id: entryId })
            router.push(`/messages/direct/${result.id}`)
          })
        }
      >
        {action.busy ? "Đang mở..." : "Nhắn tin trao đổi"}
      </Button>
      <ActionError error={action.error} />
    </div>
  )
}
