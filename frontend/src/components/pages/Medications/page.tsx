"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { reminderUrl } from "@/lib/notifications/reminder-window"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import { createClient } from "@/lib/supabase/browser"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationGroup } from "@/src/components/medications/MedicationGroup"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { LoadError } from "@/src/components/care-group/GroupState"

export default function MedicationsPage() {
  const router = useRouter()
  const search = useSearchParams()
  const {
    groups,
    currentGroup,
    currentGroupId,
    switchGroup,
    loading,
    error,
    refresh,
  } = useCareGroup(search.get("groupId"))
  const permissions = useCarePermissions(currentGroupId)
  const [userId, setUserId] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (active) setUserId(data.user?.id ?? null)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-4 border-b border-border bg-background px-6 py-4">
        <div>
          <h1 className="text-page-title">Quản lý thuốc</h1>
          <p className="text-meta mt-1 text-muted-foreground">
            Theo dõi thuốc và lịch sử uống thuốc theo từng người cao tuổi
          </p>
        </div>
        {groups.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="medication-group" className="text-sm font-medium">
              Nhóm chăm sóc
            </label>
            <select
              id="medication-group"
              value={currentGroupId ?? ""}
              onChange={(e) => {
                switchGroup(e.target.value)
                router.replace(reminderUrl(e.target.value))
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {permissions.error && (
        <div className="px-6 pt-4">
          <LoadError message={permissions.error} retry={permissions.refresh} />
        </div>
      )}
      {loading ? (
        <Skeleton className="m-6 h-48" />
      ) : error ? (
        <div role="alert" className="p-6 text-destructive">
          Không thể tải nhóm chăm sóc.{" "}
          <button className="underline" onClick={() => void refresh()}>
            Thử lại
          </button>
        </div>
      ) : currentGroup ? (
        <MedicationGroup
          key={currentGroup.id}
          groupId={currentGroup.id}
          preferredElderlyId={search.get("elderlyId")}
          onSelectElderly={(id) =>
            router.replace(reminderUrl(currentGroup.id, id))
          }
          canManage={!!userId && permissions.canManageMedications}
        />
      ) : (
        <p className="p-6 text-sm text-muted-foreground">
          Bạn chưa có nhóm chăm sóc. Hãy tạo hoặc tham gia nhóm để quản lý
          thuốc.
        </p>
      )}
    </div>
  )
}
