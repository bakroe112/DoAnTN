"use client"

import { Medicine02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import type { Medication } from "@/lib/types/medication"
import { treatmentStatus } from "@/lib/medication-plan"
import { cn } from "@/lib/utils"
import { Card } from "@/src/components/ui/card"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import { IconButton } from "@/src/components/ui/icon-button"
import { IconTile } from "@/src/components/shared/icon-tile"
import { Disclosure } from "@/src/components/shared/disclosure"
import { MedicationPlanPreview } from "./MedicationPlanPreview"
import { MedicationTreatmentActions } from "./MedicationTreatmentActions"
import { TreatmentStatusBadge } from "./MedicationStatusBadge"

interface Props {
  medication: Medication
  now: Date
  canManage?: boolean
  onEdit: (medication: Medication) => void
  onDelete: (id: string) => void
  onRecordPrn: (medication: Medication) => void
  onChanged: () => Promise<void>
}

export function MedicationCard({
  medication: med,
  now,
  canManage = false,
  onEdit,
  onDelete,
  onRecordPrn,
  onChanged,
}: Props) {
  const status = treatmentStatus(med, now)
  const archived = status === "stopped" || status === "completed"
  const plan = med.plans.find((item) => !item.valid_until)
  const hasPrescription = Boolean(
    med.doctor || med.facility || med.prescribed_on
  )
  const information = (
    <>
      <DetailsList
        className="gap-3"
        items={[
          {
            label: "Mục đích",
            value: med.indication || "Cần bổ sung mục đích sử dụng",
          },
          {
            label: "Cách dùng",
            value:
              med.use_mode === "as_needed"
                ? "Khi cần, không nhắc theo giờ"
                : "Theo lịch cố định",
          },
          ...(med.condition_names?.length
            ? [
                {
                  label: "Bệnh lý liên quan",
                  value: med.condition_names.join(", "),
                },
              ]
            : []),
        ]}
      />
      {(hasPrescription || plan) && (
        <Disclosure
          label={
            plan
              ? `Kế hoạch dùng thuốc (${plan.phases.length} giai đoạn)`
              : "Thông tin kê đơn"
          }
          className="border-t"
        >
          {hasPrescription && (
            <DetailsList
              items={[
                { label: "Bác sĩ kê đơn", value: med.doctor },
                { label: "Cơ sở", value: med.facility },
                {
                  label: "Ngày kê đơn",
                  value: med.prescribed_on?.split("-").reverse().join("/"),
                  numeric: true,
                },
              ]}
            />
          )}
          {plan && (
            <MedicationPlanPreview phases={plan.phases} mode={med.use_mode} />
          )}
        </Disclosure>
      )}
      {med.use_mode === "as_needed" && status === "active" && (
        <Button className="w-fit" onClick={() => onRecordPrn(med)}>
          Ghi nhận dùng khi cần
        </Button>
      )}
      {canManage && (
        <div className="flex flex-wrap items-start gap-2 border-t pt-3">
          <IconButton
            variant="primary-outline"
            size="icon-sm"
            onClick={() => onEdit(med)}
            icon={PencilEdit02Icon}
            label={`Sửa kế hoạch thuốc ${med.name}`}
          />
          <MedicationTreatmentActions medication={med} onChanged={onChanged} />
          {med.treatment_state !== "stopped" && (
            <Button
              variant="destructive-outline"
              size="sm"
              onClick={() => onDelete(med.id)}
            >
              Ngừng thuốc
            </Button>
          )}
        </div>
      )}
    </>
  )
  return (
    <Card
      className={cn("space-y-3 p-4 sm:p-5", archived && "bg-surface-secondary")}
    >
      <div className="flex flex-wrap items-start gap-3">
        <IconTile icon={Medicine02Icon} tone={archived ? "neutral" : "brand"} />
        <div className="min-w-0 flex-1 basis-28">
          <h4 className="text-lg font-semibold tracking-tight wrap-anywhere">
            {med.name}
          </h4>
          {med.strength && (
            <p className="text-sm wrap-anywhere text-muted-foreground tabular-nums">
              Hàm lượng {med.strength}
            </p>
          )}
        </div>
        <TreatmentStatusBadge status={status} />
      </div>
      {archived ? (
        <Disclosure label="Chi tiết thuốc" className="border-t">
          {information}
        </Disclosure>
      ) : (
        information
      )}
    </Card>
  )
}
