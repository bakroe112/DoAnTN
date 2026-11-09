"use client"

import Link from "next/link"
import { useState } from "react"
import { useElderlyDetail } from "@/lib/hooks/use-elderly"
import { useCarePermissions } from "@/lib/hooks/use-care-permissions"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { LoadError } from "@/src/components/care-group/GroupState"
import { HealthWorkspace } from "@/src/components/health/HealthWorkspace"
import { HealthSummary } from "@/src/components/health/HealthSummary"
import { MedicationWorkspace } from "@/src/components/medications/MedicationWorkspace"
import { useElderlyMedications } from "@/src/components/medications/use-elderly-medications"
import { MedicationLogView } from "@/src/components/medications/MedicationLogView"
import { ElderlyInfo } from "./ElderlyInfo"

const tabs = {
  info: "Thông tin chung",
  health: "Hồ sơ sức khỏe",
  medications: "Thuốc",
  history: "Lịch sử dùng thuốc",
  summary: "Tổng hợp sức khỏe",
}

function MedicationHistory({ elderlyId }: { elderlyId: string }) {
  const resource = useElderlyMedications(elderlyId)
  if (resource.loading) return <p>Đang tải lịch sử...</p>
  if (resource.error)
    return (
      <LoadError
        message={resource.error}
        retry={() => void resource.reload()}
      />
    )
  return <MedicationLogView logs={resource.logs} />
}

export function ElderlyDetailPage({ id }: { id: string }) {
  const detail = useElderlyDetail(id)
  const permissions = useCarePermissions(detail.data?.care_group_id ?? null)
  const [tab, setTab] = useState<keyof typeof tabs>("health")
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
      <Link href="/elderly" className="text-sm text-primary underline">
        Về danh sách người cao tuổi
      </Link>
      {detail.loading ? (
        <p>Đang tải hồ sơ...</p>
      ) : detail.error ? (
        <LoadError message={detail.error} retry={detail.refresh} />
      ) : !detail.data ? (
        <p role="alert">
          Không tìm thấy hồ sơ hoặc bạn không có quyền truy cập.
        </p>
      ) : (
        <>
          <div>
            <h1 className="text-2xl font-semibold break-words">
              {detail.data.full_name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Hồ sơ và quá trình chăm sóc sức khỏe
            </p>
          </div>
          {permissions.error && (
            <LoadError
              message={permissions.error}
              retry={permissions.refresh}
            />
          )}
          <div
            className="flex gap-2 overflow-x-auto pb-2"
            role="tablist"
            aria-label="Hồ sơ người cao tuổi"
          >
            {Object.entries(tabs).map(([key, label]) => (
              <Button
                key={key}
                id={`elderly-tab-${key}`}
                role="tab"
                aria-selected={tab === key}
                aria-controls={`elderly-panel-${key}`}
                variant={tab === key ? "default" : "outline"}
                onClick={() => setTab(key as keyof typeof tabs)}
              >
                {label}
              </Button>
            ))}
          </div>
          <Card
            role="tabpanel"
            id={`elderly-panel-${tab}`}
            aria-labelledby={`elderly-tab-${tab}`}
            className="p-4 sm:p-6"
          >
            {tab === "info" && <ElderlyInfo profile={detail.data} />}
            <div hidden={tab !== "health"}>
              <HealthWorkspace
                key={id}
                elderlyId={id}
                canEdit={permissions.canEditHealth}
              />
            </div>
            {tab === "medications" && (
              <MedicationWorkspace
                elderlyId={id}
                profiles={[detail.data]}
                canManage={permissions.canManageMedications}
                onSelect={() => {}}
              />
            )}
            {tab === "history" && <MedicationHistory elderlyId={id} />}
            {tab === "summary" && <HealthSummary profile={detail.data} />}
          </Card>
        </>
      )}
    </div>
  )
}
