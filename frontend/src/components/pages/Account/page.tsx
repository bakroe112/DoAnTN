"use client"

import Link from "next/link"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { AccountForm } from "@/src/components/account/AccountForm"
import { NotificationSettings } from "@/src/components/notifications/NotificationSettings"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"
import { AccountRoleBadge } from "@/src/components/account/AccountRoleBadge"
import { CaregiverAccount } from "@/src/components/caregiver/CaregiverAccount"

export default function AccountContainerPage() {
  const account = useCurrentProfile()
  const isCaregiver = account.profile?.account_role === "caregiver"

  if (account.loading) return <PageLoading />

  return (
    <div
      className={`w-full space-y-6 p-4 sm:p-6 ${isCaregiver ? "max-w-7xl" : "max-w-2xl"}`}
    >
      <PageHeader
        title="Tài khoản"
        description="Cập nhật thông tin để các thành viên trong nhóm dễ liên lạc với bạn."
      />
      {account.error ? (
        <LoadError message={account.error} retry={account.refresh} />
      ) : account.user ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{account.displayName}</span>
            {account.profile && (
              <AccountRoleBadge role={account.profile.account_role} />
            )}
          </div>
          <div
            className={`grid items-start gap-6 ${isCaregiver ? "lg:grid-cols-2" : ""}`}
          >
            <div className="min-w-0 space-y-6">
              <AccountForm
                key={account.user.id}
                user={account.user}
                profile={account.profile}
                displayName={account.displayName}
                avatarUrl={account.avatarUrl}
              />
              <NotificationSettings
                key={`push:${account.user.id}`}
                userId={account.user.id}
              />
            </div>
            {isCaregiver && (
              <CaregiverAccount
                key={`caregiver:${account.user.id}`}
                userId={account.user.id}
              />
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Vui lòng{" "}
          <Link
            className="text-primary underline"
            href="/auth/signin?redirect=%2Faccount"
          >
            đăng nhập
          </Link>{" "}
          để xem tài khoản.
        </p>
      )}
    </div>
  )
}
