"use client"

import { RefreshIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { createPortal } from "react-dom"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getHealthRecord } from "@/lib/services/health"
import { getMedicationsByElderlyId } from "@/lib/services/medication"
import { useResource } from "@/lib/hooks/use-resource"
import { treatmentLabels, treatmentStatus } from "@/lib/medication-plan"
import { Button } from "@/src/components/ui/button"
import { ElderlyInfo } from "@/src/components/elderly/ElderlyInfo"
import { MedicationPlanPreview } from "@/src/components/medications/MedicationPlanPreview"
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
}: {
  profile: ElderlyProfile
  data: Awaited<ReturnType<typeof loadSummary>>
}) {
  const now = new Date()
  const medications = data.medications.filter(
    (m) => !["completed", "stopped"].includes(treatmentStatus(m, now))
  )
  return (
    <article className="health-summary space-y-6 bg-background text-foreground">
      <header className="space-y-2 border-b pb-4">
        <h1 className="text-2xl font-bold">Tổng hợp sức khỏe</h1>
        <p className="text-sm">
          {profile.full_name} · Lập lúc{" "}
          {now.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
        </p>
        <p className="text-xs text-muted-foreground">
          Thông tin do nhóm chăm sóc cập nhật để trao đổi khi đi khám.
        </p>
      </header>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Thông tin cá nhân</h2>
        <ElderlyInfo profile={profile} />
      </section>
      <HealthRecordView record={data.health} />
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Kế hoạch thuốc hiện tại và tạm ngừng
        </h2>
        {!medications.length && (
          <EmptyState description="Chưa có kế hoạch thuốc hiện tại." />
        )}
        {medications.map((m) => {
          const plan = m.plans.find((p) => !p.valid_until)
          return (
            <article key={m.id} className="space-y-2 border-t pt-3 text-sm">
              <h3 className="font-semibold">
                {m.name}
                {m.strength && ` (${m.strength})`} -{" "}
                {treatmentLabels[treatmentStatus(m, now)]}
              </h3>
              <p>Mục đích: {m.indication || "Chưa cập nhật"}</p>
              {!!m.condition_names?.length && (
                <p>Bệnh lý liên quan: {m.condition_names.join(", ")}</p>
              )}
              <p>
                Cách dùng:{" "}
                {m.use_mode === "as_needed" ? "Khi cần" : "Theo lịch cố định"}
              </p>
              <p>
                Bác sĩ: {m.doctor || "Chưa cập nhật"} · Cơ sở:{" "}
                {m.facility || "Chưa cập nhật"}
              </p>
              <p>
                Ngày kê đơn:{" "}
                {m.prescribed_on?.split("-").reverse().join("/") ||
                  "Chưa cập nhật"}
              </p>
              {plan && (
                <MedicationPlanPreview phases={plan.phases} mode={m.use_mode} />
              )}
            </article>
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
  const content = <SummaryContent profile={profile} data={resource.data} />
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>In A4 / Lưu PDF</Button>
        <IconButton
          variant="outline"
          onClick={resource.refresh}
          busyLabel={resource.refreshing ? "Đang cập nhật bản tổng hợp..." : undefined}
          disabled={resource.refreshing}
          icon={RefreshIcon}
          label="Cập nhật bản tổng hợp sức khỏe"
        />
      </div>
      {content}
      {createPortal(
        <div className="health-print-root">{content}</div>,
        document.body
      )}
    </div>
  )
}
