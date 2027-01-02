import type { ComponentProps, ReactNode } from "react"
import { Briefcase01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunity } from "@/lib/hooks/use-community"
import type { useResource } from "@/lib/hooks/use-resource"
import { CARE_SKILLS } from "@/lib/community/constants"
import type { PublicProfile } from "@/lib/types/care-feedback"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { ButtonLink } from "@/src/components/ui/button-link"
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog"
import { EmptyState, LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { CareFeedbackReport } from "./CareFeedbackReport"
import { CareReviews } from "./CareReviews"

export function PublicProfileDialogContent({ name, resource, action, finalFocus }: {
  name: string
  resource: Pick<ReturnType<typeof useResource<PublicProfile | null>>, "data" | "error" | "loading" | "refresh">
  action?: ReactNode
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"]
}) {
  const account = useCommunity()
  const profile = resource.data
  const profileName = profile?.name?.trim() || name
  return (
    <DialogContent className="max-h-[88dvh] overflow-y-auto" finalFocus={finalFocus}>
      <DialogHeader className="pr-11">
        <div className="flex min-h-10 items-center justify-between gap-2">
          <DialogTitle className="min-w-0 wrap-anywhere">Hồ sơ {profileName}</DialogTitle>
          {profile?.canReport && <CareFeedbackReport key={profile.id} kind="account" target={profile.id} />}
        </div>
        <DialogDescription>Thông tin hiển thị trong cộng đồng Hestia</DialogDescription>
      </DialogHeader>
      {resource.loading ? <LoadingState /> : resource.error
        ? <LoadError message={resource.error} retry={resource.refresh} />
        : !profile ? <EmptyState description="Hồ sơ này hiện không có thông tin hiển thị." />
        : <div className="space-y-4">
          <div className="flex items-center gap-3">
            <ProfileAvatar name={profileName} src={profile.avatar} className="size-14" />
            <AccountRoleBadge role={profile.role} />
          </div>
          {action}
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
  )
}
