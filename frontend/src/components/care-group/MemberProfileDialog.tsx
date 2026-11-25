import { UserSquareIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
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
  DialogDescription,
  DialogClose,
} from "@/src/components/ui/dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { MemberCaregiverDetails } from "@/src/components/caregiver/MemberCaregiverDetails"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"

export function MemberProfileDialog({ member }: { member: CareGroupMember }) {
  const profile = member.profile
  const name = profile?.full_name?.trim() || "Chưa cập nhật"
  const phone = profile?.phone?.trim()
  const fields = [
    ["Họ tên", name],
    ["Vai trò", member.role === "owner" ? "Chủ nhóm" : "Người chăm sóc"],
  ]

  return (
    <Dialog>
      <DialogTrigger
        render={
          <IconButton
            variant="outline"
            size="icon-sm"
            icon={UserSquareIcon}
            label="Xem hồ sơ thành viên"
          />
        }
      />
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Thông tin thành viên</DialogTitle>
          <DialogDescription>
            Hồ sơ và thông tin liên hệ trong nhóm chăm sóc.
          </DialogDescription>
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
        <DialogClose render={<Button variant="outline" />}>Đóng</DialogClose>
      </DialogContent>
    </Dialog>
  )
}
