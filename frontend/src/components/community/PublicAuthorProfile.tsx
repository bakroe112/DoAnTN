"use client"

import { useState, type ReactNode } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { loadPublicProfile } from "@/lib/services/community/care-feedback"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Dialog, DialogTrigger } from "@/src/components/ui/dialog"
import { PublicProfileDialogContent } from "./PublicProfileDialogContent"

export function PublicAuthorProfile({ kind, id, name, avatar, avatarClassName, className, children }: {
  kind: "entry" | "comment"
  id: string
  name: string
  avatar: string
  avatarClassName: string
  className?: string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const resource = useResource(open ? JSON.stringify([kind, id]) : null, loadPublicProfile, "Không thể tải hồ sơ.")
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={"shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-ring " + (className ?? "")}
        aria-label={"Xem hồ sơ " + name}>
        <ProfileAvatar name={name} src={avatar} className={avatarClassName} />
      </DialogTrigger>
      <div className="min-w-0 flex-1">
        <DialogTrigger className="rounded text-sm font-semibold wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          {name}
        </DialogTrigger>
        {children}
      </div>
      <PublicProfileDialogContent name={name} resource={resource} />
    </Dialog>
  )
}
