"use client"

import { useRef, useState, type RefObject } from "react"
import { useRouter } from "next/navigation"
import { Mail01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { loadPublicProfile } from "@/lib/services/community/care-feedback"
import { openGroupPeerChat } from "@/lib/services/community/direct"
import type { MessageProfile } from "@/lib/types/care-feedback"
import { cn } from "@/lib/utils"
import { ActionError } from "@/src/components/community/CommunityShared"
import { PublicProfileDialogContent } from "@/src/components/community/PublicProfileDialogContent"
import { Dialog, DialogTrigger } from "@/src/components/ui/dialog"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { ConversationAvatar } from "./ConversationAvatar"

export function MessageProfileAvatar({ name, kind, id, className, avatarClassName, composer }: {
  name: string
  kind: "group_message" | "direct_conversation"
  id: string
  className?: string
  avatarClassName?: string
  composer?: RefObject<HTMLTextAreaElement | null>
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const focusComposer = useRef(false)
  const resource = useResource(open ? JSON.stringify([kind, id]) : null, loadPublicProfile<MessageProfile>, "Không thể tải hồ sơ.")
  const action = useCommunityAction()

  function startMessage() {
    if (composer) {
      focusComposer.current = true
      setOpen(false)
      return
    }
    void action.run(async () => {
      const conversation = kind === "group_message" ? await openGroupPeerChat(id) : id
      setOpen(false)
      router.push(`/messages/direct/${conversation}`)
    })
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (nextOpen) focusComposer.current = false
      setOpen(nextOpen)
    }}>
      <DialogTrigger
        className={cn("inline-flex shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-ring", className)}
        aria-label={`Xem hồ sơ ${name}`}
      >
        <ConversationAvatar name={name} className={avatarClassName} />
      </DialogTrigger>
      <PublicProfileDialogContent
        name={name}
        resource={resource}
        finalFocus={() => (focusComposer.current ? composer?.current : null) ?? true}
        action={resource.data?.canMessage && (
          <div className="space-y-2">
            <LoadingButton type="button" size="lg" onClick={startMessage} pendingLabel={action.busy ? "Đang mở cuộc trò chuyện" : undefined}>
              <HugeiconsIcon icon={Mail01Icon} aria-hidden />
              Nhắn tin
            </LoadingButton>
            <ActionError error={action.error} />
          </div>
        )}
      />
    </Dialog>
  )
}
