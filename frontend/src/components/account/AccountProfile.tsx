"use client"

import { PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef } from "react"
import type { ApplicationRole } from "@/lib/auth/application-access"
import type { Profile } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { AccountForm } from "./AccountForm"
import { AccountRoleBadge } from "./AccountRoleBadge"
import { ProfileAvatar } from "./ProfileAvatar"

type AccountProfileProps = {
  profile: Profile | null
  displayName: string
  avatarUrl: string
  role: ApplicationRole | null
  isAdmin: boolean
  email?: string
}

export function AccountProfile({
  profile,
  displayName,
  avatarUrl,
  role,
  isAdmin,
  email,
}: AccountProfileProps) {
  const submittingRef = useRef(false)

  return (
    <Card className="overflow-hidden">
      <div
        aria-hidden="true"
        className="relative h-24 overflow-hidden bg-linear-to-br from-brand-soft via-brand-soft to-info-soft sm:h-28"
      >
        <div className="absolute -top-24 -right-12 size-64 rounded-full border border-brand-ink/20" />
        <div className="absolute -top-16 -right-20 size-64 rounded-full border border-brand-ink/15" />
      </div>
      <div className="relative -mt-12 space-y-5 px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="space-y-3">
          <ProfileAvatar
            name={displayName}
            src={avatarUrl}
            className="size-24 bg-card ring-4 ring-card [&_[data-slot=avatar-fallback]]:bg-brand-soft [&_[data-slot=avatar-fallback]]:text-2xl [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-brand-ink"
          />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight wrap-anywhere">
              {displayName}
            </h2>
            {role && <AccountRoleBadge role={role} />}
          </div>
        </div>
        <PersistentDialog
          onOpenChange={(open, event) => {
            if (!open && submittingRef.current) event.cancel()
          }}
        >
          <DialogTrigger
            render={<Button variant="primary-outline" size="lg" />}
          >
            <HugeiconsIcon icon={PencilEdit02Icon} aria-hidden="true" />
            Chỉnh sửa hồ sơ
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Chỉnh sửa hồ sơ</DialogTitle>
              <DialogDescription>
                {isAdmin
                  ? "Cập nhật ảnh đại diện, họ tên và số điện thoại."
                  : "Thành viên cùng nhóm chăm sóc có thể xem họ tên và số điện thoại của bạn."}
              </DialogDescription>
            </DialogHeader>
            <AccountForm
              profile={profile}
              displayName={displayName}
              avatarUrl={avatarUrl}
              submittingRef={submittingRef}
            />
          </DialogContent>
        </PersistentDialog>
        <DetailsList
          layout="list"
          className="border-t pt-4"
          items={[
            { label: "Email đăng nhập", value: email },
            { label: "Số điện thoại", value: profile?.phone },
          ]}
        />
      </div>
    </Card>
  )
}
