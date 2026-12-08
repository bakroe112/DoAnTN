"use client"

import { useState } from "react"
import { BookOpen01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { AccountRole } from "@/lib/types/caregiver"
import { Button } from "@/src/components/ui/button"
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
        <DialogTrigger
          render={
            <Button
              variant="outline"
              className="h-auto min-h-24 w-28 flex-col gap-2 justify-self-start rounded-card bg-card px-3 py-4 text-center whitespace-normal"
            />
          }
        >
          <HugeiconsIcon
            icon={BookOpen01Icon}
            aria-hidden="true"
            className="size-7 text-brand-ink"
          />
          <span>Hướng dẫn</span>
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
