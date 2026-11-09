"use client"

import type { Medication, ScheduledDose } from "@/lib/types/medication"
import { treatmentLabels, treatmentStatus } from "@/lib/medication-plan"
import { Card } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
import { TodayMedicationDoses } from "./TodayMedicationDoses"
import { MedicationPlanPreview } from "./MedicationPlanPreview"
import { MedicationTreatmentActions } from "./MedicationTreatmentActions"
import { PrnIntakeDialog } from "./PrnIntakeDialog"
import { useState } from "react"

interface Props {
  medication: Medication
  doses: ScheduledDose[]
  now: Date
  canManage?: boolean
  onEdit: (medication: Medication) => void
  onDelete: (id: string) => void
  onRecord: (dose: ScheduledDose) => void
  onChanged: () => Promise<void>
}

export function MedicationCard({
  medication: med,
  doses,
  now,
  canManage = false,
  onEdit,
  onDelete,
  onRecord,
  onChanged,
}: Props) {
  const [prnOpen, setPrnOpen] = useState(false)
  const status = treatmentStatus(med, now)
  const plan = med.plans.find((p) => !p.valid_until)
  return (
    <Card className="min-w-0 gap-4 p-4 break-words">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold break-words">{med.name}</h3>
          {med.strength && (
            <p className="text-sm text-muted-foreground">
              Hàm lượng: {med.strength}
            </p>
          )}
        </div>
        <Badge variant={status === "active" ? "default" : "secondary"}>
          {treatmentLabels[status]}
        </Badge>
      </div>
      <div className="space-y-1 text-sm">
        <p>
          <strong>Mục đích:</strong>{" "}
          {med.indication || "Cần bổ sung mục đích sử dụng"}
        </p>
        <p className="text-muted-foreground">
          {med.use_mode === "as_needed"
            ? "Dùng khi cần, không nhắc theo giờ"
            : "Dùng theo lịch cố định"}
        </p>
        {!!med.condition_names?.length && (
          <p>Bệnh lý liên quan: {med.condition_names.join(", ")}</p>
        )}
        {(med.doctor || med.facility || med.prescribed_on) && (
          <p className="text-muted-foreground">
            {[med.doctor, med.facility, med.prescribed_on]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
      </div>
      {plan && (
        <details>
          <summary className="text-sm font-medium">
            Kế hoạch dùng thuốc ({plan.phases.length} giai đoạn)
          </summary>
          <div className="mt-3">
            <MedicationPlanPreview phases={plan.phases} mode={med.use_mode} />
          </div>
        </details>
      )}
      {med.use_mode === "scheduled" ? (
        <TodayMedicationDoses doses={doses} now={now} onRecord={onRecord} />
      ) : (
        <Button
          variant="primary-outline"
          disabled={status !== "active"}
          onClick={() => setPrnOpen(true)}
        >
          Ghi nhận dùng khi cần
        </Button>
      )}
      {canManage && (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button
            variant="primary-outline"
            size="sm"
            onClick={() => onEdit(med)}
          >
            Sửa kế hoạch
          </Button>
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
      {prnOpen && (
        <PrnIntakeDialog
          medication={med}
          onClose={() => setPrnOpen(false)}
          onChanged={onChanged}
        />
      )}
    </Card>
  )
}
