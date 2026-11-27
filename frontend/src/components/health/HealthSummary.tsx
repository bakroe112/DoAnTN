"use client"

import { RefreshIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { createPortal } from "react-dom"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getHealthRecord } from "@/lib/services/health"
import { getMedicationsByElderlyId } from "@/lib/services/medication"
import { useResource } from "@/lib/hooks/use-resource"
import { treatmentStatus } from "@/lib/medication-plan"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import { PageHeader } from "@/src/components/ui/page-header"
import { ElderlyInfo } from "@/src/components/elderly/ElderlyInfo"
import { MedicationPlanPreview } from "@/src/components/medications/MedicationPlanPreview"
import { TreatmentStatusBadge } from "@/src/components/medications/MedicationStatusBadge"
import { HealthRecordView } from "./HealthRecordView"
import {
  LoadingState,
  LoadError,
  EmptyState,
} from "@/src/components/ui/resource-state"

async function loadSummary(id: string) {
  const [health, medications] = await Promise.all([
    getHealthRecord(id),
    getMedicationsByElderlyId(id),
  ])
  return { health, medications }
}

function SummaryContent({
  profile,
  data,
  preparedAt,
  print = false,
}: {
  profile: ElderlyProfile
  data: Awaited<ReturnType<typeof loadSummary>>
  preparedAt: Date
  print?: boolean
}) {
  const medications = data.medications.filter(
    (m) => !["completed", "stopped"].includes(treatmentStatus(m, preparedAt))
  )
  return (
    <article className="health-summary space-y-6 bg-background text-foreground">
      <header className="space-y-2 rounded-2xl border bg-brand-soft p-4 sm:p-6">
        <PageHeader as={print ? "h1" : "h2"} title="Tổng hợp sức khỏe" />
        <p className="text-body font-medium wrap-anywhere tabular-nums">
          {profile.full_name} · Lập lúc{" "}
          {preparedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
        </p>
        <p className="text-meta text-muted-foreground">
          Thông tin do nhóm chăm sóc cập nhật để trao đổi khi đi khám.
        </p>
      </header>
      <ElderlyInfo profile={profile} />
      <section className="space-y-4">
        <PageHeader as="h2" title="Hồ sơ sức khỏe" />
        <HealthRecordView record={data.health} />
      </section>
      <section className="space-y-4">
        <PageHeader as="h2" title="Kế hoạch thuốc hiện tại và tạm ngừng" />
        {!medications.length && (
          <EmptyState description="Chưa có kế hoạch thuốc hiện tại." />
        )}
        {medications.map((m) => {
          const plan = m.plans.find((p) => !p.valid_until)
          return (
            <Card key={m.id} role="article" className="space-y-4 p-4 sm:p-5">
              <PageHeader
                as="h3"
                title={m.name}
                description={m.strength || undefined}
                actions={
                  <TreatmentStatusBadge
                    status={treatmentStatus(m, preparedAt)}
                  />
                }
              />
              <div className="health-grid grid items-start gap-4 lg:grid-cols-2">
                <DetailsList
                  items={[
                    { label: "Mục đích", value: m.indication },
                    {
                      label: "Cách dùng",
                      value:
                        m.use_mode === "as_needed"
                          ? "Khi cần"
                          : "Theo lịch cố định",
                    },
                    { label: "Bác sĩ", value: m.doctor },
                    { label: "Cơ sở", value: m.facility },
                    {
                      label: "Ngày kê đơn",
                      value: m.prescribed_on?.split("-").reverse().join("/"),
                      numeric: true,
                    },
                    ...(m.condition_names?.length
                      ? [
                          {
                            label: "Bệnh lý liên quan",
                            value: m.condition_names.join(", "),
                          },
                        ]
                      : []),
                  ]}
                />
                {plan && (
                  <MedicationPlanPreview
                    phases={plan.phases}
                    mode={m.use_mode}
                  />
                )}
              </div>
            </Card>
          )
        })}
      </section>
    </article>
  )
}

export function HealthSummary({ profile }: { profile: ElderlyProfile }) {
  const resource = useResource(
    profile.id,
    loadSummary,
    "Không thể tải bản tổng hợp sức khỏe"
  )
  if (resource.loading)
    return <LoadingState>Đang tải bản tổng hợp...</LoadingState>
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />
  if (!resource.data) return null
  const preparedAt = new Date()
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>In A4 / Lưu PDF</Button>
        <IconButton
          variant="outline"
          onClick={resource.refresh}
          busyLabel={
            resource.refreshing ? "Đang cập nhật bản tổng hợp..." : undefined
          }
          disabled={resource.refreshing}
          icon={RefreshIcon}
          label="Cập nhật bản tổng hợp sức khỏe"
        />
      </div>
      <SummaryContent
        profile={profile}
        data={resource.data}
        preparedAt={preparedAt}
      />
      {createPortal(
        <div className="health-print-root">
          <SummaryContent
            profile={profile}
            data={resource.data}
            preparedAt={preparedAt}
            print
          />
        </div>,
        document.body
      )}
    </div>
  )
}
