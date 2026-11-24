import { useEffect } from "react"
import { useCurrentProfile } from "@/lib/hooks/use-current-profile"
import { useResource } from "@/lib/hooks/use-resource"
import { getSavedBankAccounts } from "@/lib/services/billing-bank-accounts"
import { getGroupTransferSettings } from "@/lib/services/billing-transfers"
import { cn } from "@/lib/utils"
import { Card } from "@/src/components/ui/card"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { GroupTransferForm } from "./GroupTransferForm"
import { SavedBankAccounts } from "./SavedBankAccounts"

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
    <Card className="space-y-4 p-4 sm:p-5">
      <h2 className="font-semibold">Nhận chuyển khoản</h2>
      <div className={cn("grid gap-4", groupId && "lg:grid-cols-2 lg:gap-5")}>
        <div className="min-w-0 space-y-3">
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
        </div>
        {groupId && (
          <div className="min-w-0 space-y-3 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            <h3 className="text-sm font-medium">Thông tin của nhóm này</h3>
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
          </div>
        )}
      </div>
    </Card>
  )
}
