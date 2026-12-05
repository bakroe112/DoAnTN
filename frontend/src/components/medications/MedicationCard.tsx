"use client"

import {
  ArrowRight01Icon,
  Medicine02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRef, useState } from "react"
import type { Medication } from "@/lib/types/medication"
import { treatmentStatus } from "@/lib/medication-plan"
import { cn } from "@/lib/utils"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog"
import { IconButton } from "@/src/components/ui/icon-button"
import { MedicationPlanPreview } from "./MedicationPlanPreview"
import { MedicationTreatmentActions } from "./MedicationTreatmentActions"
import { TreatmentStatusBadge } from "./MedicationStatusBadge"
import styles from "./medication-card.module.css"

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
  const [open, setOpen] = useState(false)
  const nextAction = useRef<(() => void) | null>(null)
  const status = treatmentStatus(med, now)
  const archived = status === "stopped" || status === "completed"
  const plan = med.plans.find((item) => !item.valid_until)
  const hasPrescription = med.doctor || med.facility || med.prescribed_on
  const summary = [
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
  ]

  function openAfterDetails(action: () => void) {
    nextAction.current = action
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (isOpen) return
        const action = nextAction.current
        nextAction.current = null
        action?.()
      }}
    >
      <ProfilePanel
        heading="h4"
        title={<span className="line-clamp-2">{med.name}</span>}
        icon={Medicine02Icon}
        className={cn(styles.panel, styles.card, archived && styles.archived)}
        bodyClassName="flex min-h-0 flex-col"
      >
        <div className="min-h-0 flex-1 space-y-3 overflow-hidden">
          <div className="space-y-1.5">
            <TreatmentStatusBadge status={status} />
            {med.strength && (
              <p className="text-meta line-clamp-1 wrap-anywhere text-muted-foreground tabular-nums">
                Hàm lượng {med.strength}
              </p>
            )}
          </div>
          <DetailsList
            layout="list"
            items={summary}
            valueClassName="line-clamp-2"
          />
        </div>
        <div className="border-t pt-2">
          <DialogTrigger
            render={<Button variant="ghost" size="lg" />}
            aria-label={`Chi tiết thuốc ${med.name}`}
            className="w-full justify-between px-2 text-brand-ink"
          >
            Chi tiết thuốc
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
          </DialogTrigger>
        </div>
      </ProfilePanel>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{med.name}</DialogTitle>
          <div>
            <TreatmentStatusBadge status={status} />
          </div>
        </DialogHeader>
        <DetailsList
          items={[
            ...(med.strength
              ? [{ label: "Hàm lượng", value: med.strength }]
              : []),
            ...summary,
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
        {hasPrescription ? (
          <section className="space-y-3 border-t pt-3">
            <h3 className="text-sm font-semibold">Thông tin kê đơn</h3>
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
          </section>
        ) : null}
        {plan && (
          <section className="space-y-3 border-t pt-3">
            <h3 className="text-sm font-semibold">
              Kế hoạch dùng thuốc ({plan.phases.length} giai đoạn)
            </h3>
            <MedicationPlanPreview phases={plan.phases} mode={med.use_mode} />
          </section>
        )}
        {med.use_mode === "as_needed" && status === "active" && (
          <Button
            className="w-fit"
            onClick={() => openAfterDetails(() => onRecordPrn(med))}
          >
            Ghi nhận dùng khi cần
          </Button>
        )}
        {canManage && (
          <div className="flex flex-wrap items-start gap-2 border-t pt-3">
            <IconButton
              variant="primary-outline"
              size="icon-sm"
              onClick={() => openAfterDetails(() => onEdit(med))}
              icon={PencilEdit02Icon}
              label={`Sửa kế hoạch thuốc ${med.name}`}
            />
            <MedicationTreatmentActions
              medication={med}
              onChanged={onChanged}
            />
            {med.treatment_state !== "stopped" && (
              <Button
                variant="destructive-outline"
                size="sm"
                onClick={() => openAfterDetails(() => onDelete(med.id))}
              >
                Ngừng thuốc
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
