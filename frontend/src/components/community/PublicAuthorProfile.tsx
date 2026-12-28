"use client"

import { useState, type ReactNode } from "react"
import { Briefcase01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { CARE_SKILLS } from "@/lib/community/constants"
import { loadPublicProfile } from "@/lib/services/community/care-feedback"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { ButtonLink } from "@/src/components/ui/button-link"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog"
import { EmptyState, LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { CareFeedbackReport } from "./CareFeedbackReport"
import { CareReviews } from "./CareReviews"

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
  const account = useCommunity()
  const resource = useResource(open ? JSON.stringify([kind, id]) : null, loadPublicProfile, "Không thể tải hồ sơ.")
  const profile = resource.data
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
      <DialogContent className="max-h-[88dvh] overflow-y-auto">
        <DialogHeader className="pr-11">
          <div className="flex min-h-10 items-center justify-between gap-2">
            <DialogTitle className="min-w-0 wrap-anywhere">Hồ sơ {profile?.name ?? name}</DialogTitle>
            {profile?.canReport && <CareFeedbackReport key={profile.id} kind="account" target={profile.id} />}
          </div>
          <DialogDescription>Thông tin hiển thị trong cộng đồng Hestia</DialogDescription>
        </DialogHeader>
        {resource.loading ? <LoadingState /> : resource.error
          ? <LoadError message={resource.error} retry={resource.refresh} />
          : !profile ? <EmptyState description="Hồ sơ này hiện không có thông tin hiển thị." />
          : <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ProfileAvatar name={profile.name} src={profile.avatar} className="size-14" />
              <AccountRoleBadge role={profile.role} />
            </div>
            {profile.role === "caregiver" && account.user && (account.role === "owner" || account.user.id === profile.id) &&
              <CareReviews key={profile.id} peer={profile.id} viewer={account.user.id} />}
            {profile.work && (
              <section className="space-y-2">
                <h3 className="font-semibold">Hồ sơ nghề nghiệp</h3>
                <p className="text-sm">{profile.work.years} năm kinh nghiệm</p>
                {profile.work.skills?.length > 0 && <p className="text-sm">{profile.work.skills.map((skill) => CARE_SKILLS[skill] ?? skill).join(" · ")}</p>}
                <p className="whitespace-pre-wrap wrap-anywhere text-sm">{profile.work.introduction}</p>
                <ButtonLink href={"/community/" + profile.work.entryId} variant="outline" size="sm">
                  <HugeiconsIcon icon={Briefcase01Icon} aria-hidden />
                  Xem hồ sơ nhận việc
                </ButtonLink>
              </section>
            )}
          </div>}
      </DialogContent>
    </Dialog>
  )
}
