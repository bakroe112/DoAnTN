"use client"

import { useState } from "react"
import { BookOpen01Icon } from "@hugeicons/core-free-icons"
import type { AccountRole } from "@/lib/types/caregiver"
import { ShortcutButton } from "@/src/components/shared/shortcut-button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog"
import { GuideCarousel } from "./GuideCarousel"
import { guideRoles } from "./steps"

export function GuideDialog({
  role,
  open,
  onClose,
}: {
  role: AccountRole
  open?: boolean
  onClose?: () => void
}) {
  const [replaying, setReplaying] = useState(false)

  function changeOpen(next: boolean) {
    if (open === undefined) setReplaying(next)
    else if (!next) onClose?.()
  }

  return (
    <Dialog open={open ?? replaying} onOpenChange={changeOpen}>
      {open === undefined && (
        <DialogTrigger render={<ShortcutButton icon={BookOpen01Icon} />}>
          Hướng dẫn
        </DialogTrigger>
      )}
      <DialogContent className="max-w-5xl motion-reduce:animate-none">
        <DialogHeader>
          <DialogTitle>Hướng dẫn sử dụng Hestia</DialogTitle>
          <DialogDescription>Dành cho {guideRoles[role]}</DialogDescription>
        </DialogHeader>
        <GuideCarousel role={role} onFinish={() => changeOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
