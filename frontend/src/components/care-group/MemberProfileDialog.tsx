import type { CareGroupMember } from "@/lib/types/care-group"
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

export function MemberProfileDialog({ member }: { member: CareGroupMember }) {
  const profile = member.profile
  const name = profile?.full_name?.trim() || "Chưa cập nhật"
  const phone = profile?.phone?.trim()
  const fields = [
    ["Họ tên", name],
    ["Vai trò", member.role === "owner" ? "Chủ nhóm" : "Người chăm sóc"],
    ["Quan hệ", member.relationship?.trim() || "Chưa cập nhật"],
    ["Trạng thái", member.status === "active" ? "Đang hoạt động" : "Tạm ngưng"],
  ]

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Xem thông tin
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Thông tin thành viên</DialogTitle>
          <DialogDescription>
            Hồ sơ và thông tin liên hệ trong nhóm chăm sóc.
          </DialogDescription>
        </DialogHeader>
        {profile ? (
          <ProfileAvatar
            name={name}
            src={profile.avatar_url}
            className="size-14"
          />
        ) : (
          <p role="alert" className="text-sm text-muted-foreground">
            Không tìm thấy hồ sơ hoặc bạn không có quyền xem thông tin cá nhân
            của thành viên này.
          </p>
        )}
        <dl className="space-y-3 text-sm">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
          <div>
            <dt className="text-muted-foreground">Số điện thoại</dt>
            <dd className="break-words">
              {phone ? (
                <a className="text-primary underline" href={`tel:${phone}`}>
                  {phone}
                </a>
              ) : (
                "Chưa cập nhật"
              )}
            </dd>
          </div>
        </dl>
        <DialogClose render={<Button variant="outline" />}>Đóng</DialogClose>
      </DialogContent>
    </Dialog>
  )
}
