"use client"

import Link from "next/link"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { AccountForm } from "@/src/components/account/AccountForm"
import { NotificationSettings } from "@/src/components/notifications/NotificationSettings"
import { PageLoading, LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"

export default function AccountContainerPage() {
  const account = useCurrentProfile()

  if (account.loading) return <PageLoading />

  return (
    <div className="w-full max-w-2xl space-y-6 p-4 sm:p-6">
      <PageHeader
        title="Tài khoản"
        description="Cập nhật thông tin để các thành viên trong nhóm dễ liên lạc với bạn."
      />
      {account.error ? (
        <LoadError message={account.error} retry={account.refresh} />
      ) : account.user ? (
        <>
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
