"use client"

import { createContext, useContext, useEffect, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { communityIdentity } from "../services/community/entries"
import { ADMIN_DASHBOARD_PATH, applicationRole, DASHBOARD_PATH } from "../auth/application-access"
import { useCurrentProfile } from "./use-current-profile"
import { useResource } from "./use-resource"

function useResolvedAccount() {
  const account = useCurrentProfile()
  const pathname = usePathname()
  const identity = useResource(
    account.user ? JSON.stringify([account.user.id, pathname]) : null,
    communityIdentity,
    "Không thể xác nhận quyền truy cập"
  )
  const refreshIdentity = identity.refresh
  useEffect(() => {
    window.addEventListener("community-account-changed", refreshIdentity)
    window.addEventListener("focus", refreshIdentity)
    return () => {
      window.removeEventListener("community-account-changed", refreshIdentity)
      window.removeEventListener("focus", refreshIdentity)
    }
  }, [refreshIdentity])
  const previousIdentity = identity.lastResolved
  const previousUserId = previousIdentity
    ? (JSON.parse(previousIdentity.key) as [string, string])[0]
    : null
  const displayIdentity = identity.data ??
    (identity.loading && account.user?.id === previousUserId ? previousIdentity?.data : null)
  const role = applicationRole(displayIdentity?.is_admin === true, account.profile?.account_role)
  return {
    ...account,
    identity: identity.data,
    hasDisplayIdentity: Boolean(displayIdentity),
    role,
    isAdmin: role === "admin",
    homeHref: role === "admin" ? ADMIN_DASHBOARD_PATH : DASHBOARD_PATH,
    loading: account.loading || identity.loading,
    error: account.error ?? identity.error ?? identity.refreshError,
    refreshIdentity,
  }
}

const AccountContext = createContext<ReturnType<typeof useResolvedAccount> | null>(null)

export function AccountAccessProvider({ children }: { children: ReactNode }) {
  const account = useResolvedAccount()
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>
}

export function useAccountAccess() {
  const account = useContext(AccountContext)
  if (!account) throw new Error("AccountAccessProvider is required")
  return account
}
