import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { CareGroupMember } from "@/lib/types/care-group"
import { DetailsList } from "@/src/components/ui/details-list"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { MemberCaregiverDetails } from "@/src/components/caregiver/MemberCaregiverDetails"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { CarePeerActions, CarePeerReviews } from "@/src/components/community/CarePeerActions"

export function MemberProfileDialog({
  member,
  name,
}: {
  member: CareGroupMember
  name: string
}) {
  const profile = member.profile
  const phone = profile?.phone?.trim()
  const fields = [
    ["Họ tên", profile?.full_name?.trim() || "Chưa cập nhật"],
    ["Vai trò", member.role === "owner" ? "Chủ nhóm" : "Người chăm sóc"],
  ]

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            className="h-auto w-full justify-start gap-3 rounded-none px-4 py-3 text-left whitespace-normal focus-visible:-outline-offset-2"
            aria-label={`Xem hồ sơ ${name}`}
          />
        }
      >
        <span aria-hidden="true" className="shrink-0">
          <ProfileAvatar
            name={name}
            src={profile?.avatar_url}
            className="size-11"
          />
        </span>
        <span className="min-w-0 flex-1 text-base font-semibold wrap-anywhere text-foreground">
          {name}
        </span>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          aria-hidden="true"
          className="size-4 text-brand-ink"
        />
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader className="pr-11">
          <div className="flex min-h-10 items-center justify-between gap-2">
            <DialogTitle className="min-w-0 wrap-anywhere">Thông tin thành viên</DialogTitle>
            <CarePeerActions peer={member.user_id} />
          </div>
        </DialogHeader>
        {profile ? (
          <div className="flex flex-col items-center gap-3">
            <ProfileAvatar
              name={name}
              src={profile.avatar_url}
              className="size-14"
            />
            <AccountRoleBadge role={profile.account_role} />
          </div>
        ) : (
          <FeedbackMessage className="text-muted-foreground">
            Không tìm thấy hồ sơ hoặc bạn không có quyền xem thông tin cá nhân
            của thành viên này.
          </FeedbackMessage>
        )}
        <DetailsList
          layout="grid"
          className="grid-cols-2"
          items={[
            ...fields.map(([label, value]) => ({ label, value })),
            {
              label: "Số điện thoại",
              value: phone ? (
                <a className="text-primary underline" href={`tel:${phone}`}>
                  {phone}
                </a>
              ) : null,
            },
          ]}
        />
        {profile?.account_role === "caregiver" && (
          <MemberCaregiverDetails userId={member.user_id} />
        )}
        {profile?.account_role === "caregiver" && <CarePeerReviews peer={member.user_id} />}
        <DialogClose render={<Button variant="outline" />}>Đóng</DialogClose>
      </DialogContent>
    </Dialog>
  )
}
