"use client"

import Link from "next/link"
import { useCommunity } from "@/lib/hooks/use-community"
import { cn } from "@/lib/utils"
import { AccountProfile } from "@/src/components/account/AccountProfile"
import { AccountSettings } from "@/src/components/account/AccountSettings"
import { SupportRequestDialog } from "@/src/components/account/SupportRequestDialog"
import { CaregiverAccount } from "@/src/components/caregiver/CaregiverAccount"
import { GuideDialog } from "@/src/components/getting-started/GuideDialog"
import { PageHeader } from "@/src/components/ui/page-header"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"

export default function AccountContainerPage() {
  const account = useCommunity()
  const guideRole = account.role === "owner" || account.role === "caregiver"
    ? account.role
    : null

  if (account.loading) return <PageLoading />

  return (
    <div className="workspace flex flex-1 flex-col gap-5 pb-24 sm:gap-6 sm:pb-24 xl:pb-24">
      <PageHeader title={account.isAdmin ? "Tài khoản admin" : "Tài khoản"} />
      {account.error ? (
        <LoadError message={account.error} retry={account.refresh} />
      ) : account.user ? (
        <>
          <div
            className={cn(
              "grid items-start gap-5 sm:gap-6",
              guideRole
                ? "md:grid-cols-[minmax(16rem,2fr)_minmax(0,3fr)] xl:grid-cols-[24rem_minmax(0,1fr)]"
                : "max-w-sm"
            )}
          >
            <AccountProfile
              key={account.user.id}
              profile={account.profile}
              displayName={account.displayName}
              avatarUrl={account.avatarUrl}
              role={account.role}
              isAdmin={account.isAdmin}
              email={account.user.email}
            />
            {guideRole && (
              <div key={account.user.id} className="grid min-w-0 gap-5 sm:gap-6">
                <div className="flex flex-wrap gap-3">
                  <GuideDialog role={guideRole} />
                  {account.identity?.active && <SupportRequestDialog />}
                </div>
                {guideRole === "caregiver" && (
                  <CaregiverAccount userId={account.user.id} />
                )}
              </div>
            )}
          </div>
          <AccountSettings
            key={account.user.id}
            admin={account.isAdmin}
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
