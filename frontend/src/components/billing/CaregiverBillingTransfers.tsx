import { BankIcon, QrCodeIcon } from "@hugeicons/core-free-icons"
import { useEffect } from "react"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { useResource } from "@/lib/hooks/use-resource"
import { getSavedBankAccounts } from "@/lib/services/billing-bank-accounts"
import { getGroupTransferSettings } from "@/lib/services/billing-transfers"
import { PageHeader } from "@/src/components/ui/page-header"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { GroupTransferForm } from "./GroupTransferForm"
import { SavedBankAccounts } from "./SavedBankAccounts"
import styles from "./billing-workspace.module.css"

export function CaregiverBillingTransfers({
  groupId,
}: {
  groupId: string | null
}) {
  const { profile, error, refresh } = useCurrentProfile()
  if (error) return <LoadError message={error} retry={refresh} />
  if (profile?.account_role !== "caregiver") return null
  return (
    <TransferSettings key={profile.id} userId={profile.id} groupId={groupId} />
  )
}

function TransferSettings({
  userId,
  groupId,
}: {
  userId: string
  groupId: string | null
}) {
  const library = useResource(
    userId,
    getSavedBankAccounts,
    "Không thể tải tài khoản ngân hàng đã lưu."
  )
  const settings = useResource(
    groupId ? JSON.stringify([groupId, userId]) : null,
    getGroupTransferSettings,
    "Không thể tải thông tin nhận chuyển khoản."
  )
  const refreshLibrary = library.refresh
  const refreshSettings = settings.refresh

  useEffect(() => {
    function refresh() {
      refreshLibrary()
      refreshSettings()
    }
    window.addEventListener("focus", refresh)
    return () => window.removeEventListener("focus", refresh)
  }, [refreshLibrary, refreshSettings])

  const libraryError = library.error || library.refreshError
  const settingsError = settings.error || settings.refreshError
  return (
    <section aria-label="Nhận chuyển khoản" className="space-y-4">
      <PageHeader
        as="h2"
        title="Nhận chuyển khoản"
        className="border-b pb-3"
        titleClassName="text-brand-ink"
      />
      <div className={groupId ? styles.transfers : undefined}>
        <ProfilePanel
          title="Tài khoản ngân hàng đã lưu"
          icon={BankIcon}
          bodyClassName="space-y-3"
        >
          {library.loading && (
            <LoadingState>Đang tải tài khoản ngân hàng...</LoadingState>
          )}
          {libraryError && (
            <LoadError message={libraryError} retry={refreshLibrary} />
          )}
          {library.data && (
            <SavedBankAccounts
              accounts={library.data}
              onChanged={() => {
                refreshLibrary()
                refreshSettings()
              }}
            />
          )}
        </ProfilePanel>
        {groupId && (
          <ProfilePanel
            title="Thông tin nhận tiền của nhóm"
            icon={QrCodeIcon}
            bodyClassName="space-y-3"
          >
            {settings.loading && (
              <LoadingState>
                Đang tải thông tin nhận chuyển khoản...
              </LoadingState>
            )}
            {settingsError && (
              <LoadError message={settingsError} retry={refreshSettings} />
            )}
            {library.data && !settings.loading && !settings.error && (
              <GroupTransferForm
                key={groupId}
                groupId={groupId}
                userId={userId}
                settings={settings.data}
                accounts={library.data}
                refreshing={
                  library.refreshing ||
                  settings.refreshing ||
                  Boolean(libraryError || settingsError)
                }
                onSaved={refreshSettings}
                onReload={refreshSettings}
              />
            )}
          </ProfilePanel>
        )}
      </div>
    </section>
  )
}
