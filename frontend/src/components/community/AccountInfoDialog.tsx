"use client"

import { useResource } from "@/lib/hooks/use-resource"
import { accountDetails } from "@/lib/services/community/admin"
import { displayTime, CARE_SKILLS } from "@/lib/community/constants"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/src/components/ui/dialog"
import { DetailsList } from "@/src/components/ui/details-list"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { ProfileAvatar } from "../account/ProfileAvatar"
import { AccountRoleBadge } from "../account/AccountRoleBadge"

export function AccountInfoDialog({ accountId, onClose }: { accountId: string | null; onClose: () => void }) {
  const resource = useResource(accountId, accountDetails, "Không thể tải thông tin tài khoản")
  const account = resource.data
  const profession = account?.caregiver_profile
  return (
    <Dialog
      open={accountId !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Thông tin tài khoản</DialogTitle>
          <DialogDescription>Thông tin liên hệ, trạng thái và hồ sơ nghề nghiệp của tài khoản.</DialogDescription>
        </DialogHeader>
        {resource.loading ? (
          <LoadingState />
        ) : resource.error ? (
          <LoadError message={resource.error} retry={resource.refresh} />
        ) : (
          account && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <ProfileAvatar name={account.full_name} src={account.avatar_url} className="size-12" />
                <div className="min-w-0 space-y-1">
                  <h2 className="font-semibold wrap-anywhere">{account.full_name}</h2>
                  <AccountRoleBadge role={account.is_admin ? "admin" : account.account_role} />
                </div>
              </div>
              <DetailsList
                items={[
                  { label: "Email", value: account.email },
                  { label: "Số điện thoại", value: account.phone },
                  {
                    label: "Trạng thái",
                    value: account.locked ? "Đã khóa" : account.sign_in_disabled ? "Tạm ngừng đăng nhập" : "Hoạt động",
                  },
                  { label: "Xác nhận email", value: account.email_confirmed ? "Đã xác nhận" : "Chưa xác nhận" },
                  { label: "Ngày tạo tài khoản", value: displayTime(account.created_at) },
                  {
                    label: "Đăng nhập gần nhất",
                    value: account.last_sign_in_at ? displayTime(account.last_sign_in_at) : "Chưa đăng nhập",
                  },
                  { label: "Số bài đăng", value: account.content_count, numeric: true },
                ]}
              />
              {profession && (
                <section className="space-y-3 border-t pt-4">
                  <h3 className="font-semibold">Hồ sơ nghề nghiệp</h3>
                  <DetailsList
                    items={[
                      { label: "Giới thiệu", value: profession.introduction },
                      { label: "Kinh nghiệm", value: `${profession.years_experience} năm` },
                      { label: "Kỹ năng", value: profession.skills.map((s) => CARE_SKILLS[s] ?? s).join(", ") },
                      { label: "Mô tả kinh nghiệm", value: profession.experience_description },
                    ]}
                  />
                </section>
              )}
            </div>
          )
        )}
      </DialogContent>
    </Dialog>
  )
}
