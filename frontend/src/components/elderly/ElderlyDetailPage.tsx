"use client"

import Link from "next/link"
import { useState } from "react"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import { useElderlyDetail } from "@/lib/hooks/use-elderly"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { Card } from "@/src/components/ui/card"
import { HealthWorkspace } from "@/src/components/health/HealthWorkspace"
import { HealthSummary } from "@/src/components/health/HealthSummary"
import { MedicationWorkspace } from "@/src/components/medications/MedicationWorkspace"
import { useElderlyMedications } from "@/src/components/medications/use-elderly-medications"
import { MedicationLogView } from "@/src/components/medications/MedicationLogView"
import { ElderlyInfo } from "./ElderlyInfo"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { PageHeader } from "@/src/components/ui/page-header"

const tabs = {
  info: "Thông tin chung",
  health: "Hồ sơ sức khỏe",
  medications: "Thuốc",
  history: "Lịch sử dùng thuốc",
  summary: "Tổng hợp sức khỏe",
}

function MedicationHistory({ elderlyId }: { elderlyId: string }) {
  const resource = useElderlyMedications(elderlyId)
  if (resource.loading) return <LoadingState>Đang tải lịch sử...</LoadingState>
  if (resource.error)
    return (
      <LoadError
        message={resource.error}
        retry={() => void resource.reload()}
      />
    )
  return <MedicationLogView logs={resource.logs} />
}

export function ElderlyDetailPage({
  id,
  canManage,
}: {
  id: string
  canManage: boolean
}) {
  const detail = useElderlyDetail(id)
  const permissions = useCarePermissions(detail.data?.care_group_id ?? null)
  const [tab, setTab] = useState<keyof typeof tabs>("health")
  const [visitedTabs, setVisitedTabs] = useState<Set<keyof typeof tabs>>(
    () => new Set(["health"])
  )

  function selectTab(next: keyof typeof tabs) {
    setTab(next)
    setVisitedTabs((visited) =>
      visited.has(next) ? visited : new Set([...visited, next])
    )
  }
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
      <Link href="/elderly" className="text-sm text-primary underline">
        Về danh sách người cao tuổi
      </Link>
      {detail.loading ? (
        <LoadingState>Đang tải hồ sơ...</LoadingState>
      ) : detail.error ? (
        <LoadError message={detail.error} retry={detail.refresh} />
      ) : !detail.data ? (
        <FeedbackMessage>
          Không tìm thấy hồ sơ hoặc bạn không có quyền truy cập.
        </FeedbackMessage>
      ) : (
        <>
          <PageHeader
            title={detail.data.full_name}
            description="Hồ sơ và quá trình chăm sóc sức khỏe"
            titleClassName="text-2xl font-semibold break-words"
          />
          {permissions.error && (
            <LoadError
              message={permissions.error}
              retry={permissions.refresh}
            />
          )}
          <TabNavigation
            items={tabs}
            value={tab}
            onValueChange={selectTab}
            label="Hồ sơ người cao tuổi"
            idPrefix="elderly"
          />
          <Card
            role="tabpanel"
            id={`elderly-panel-${tab}`}
            aria-labelledby={`elderly-tab-${tab}`}
            className="p-4 sm:p-6"
          >
            {visitedTabs.has("info") && (
              <div hidden={tab !== "info"}>
                <ElderlyInfo
                  profile={detail.data}
                  canEdit={canManage}
                  onSaved={detail.replace}
                />
              </div>
            )}
            <div hidden={tab !== "health"}>
              <HealthWorkspace
                key={id}
                elderlyId={id}
                canEdit={permissions.canEditHealth}
              />
            </div>
            {visitedTabs.has("medications") && (
              <div hidden={tab !== "medications"}>
                <MedicationWorkspace
                  elderlyId={id}
                  profiles={[detail.data]}
                  canManage={permissions.canManageMedications}
                  onSelect={() => {}}
                />
              </div>
            )}
            {tab === "history" && <MedicationHistory elderlyId={id} />}
            {tab === "summary" && <HealthSummary profile={detail.data} />}
          </Card>
        </>
      )}
    </div>
  )
}
