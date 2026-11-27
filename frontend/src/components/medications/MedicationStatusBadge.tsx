import {
  Alert02Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { MedicationStatus, TreatmentStatus } from "@/lib/types/medication"
import { treatmentLabels } from "@/lib/medication-plan"
import { Badge } from "@/src/components/ui/badge"

const statusConfig = {
  TAKEN: { variant: "success", label: "Đã uống", icon: CheckmarkCircle02Icon },
  PENDING: { variant: "pending", label: "Chưa ghi nhận", icon: Clock01Icon },
  SKIPPED: { variant: "warning", label: "Đã bỏ qua", icon: CancelCircleIcon },
  MISSED: { variant: "destructive", label: "Đã bỏ lỡ", icon: Alert02Icon },
} as const

const treatmentTones = {
  active: "success",
  paused: "warning",
  stopped: "destructive",
  upcoming: "secondary",
  completed: "pending",
  between_phases: "secondary",
} as const

export function TreatmentStatusBadge({ status }: { status: TreatmentStatus }) {
  return (
    <Badge variant={treatmentTones[status]}>{treatmentLabels[status]}</Badge>
  )
}

export function MedicationStatusBadge({
  status,
}: {
  status: MedicationStatus
}) {
  const config = statusConfig[status]
  return (
    <Badge variant={config.variant}>
      <HugeiconsIcon
        icon={config.icon}
        aria-hidden="true"
        className="size-3.5 shrink-0"
      />
      {config.label}
    </Badge>
  )
}
