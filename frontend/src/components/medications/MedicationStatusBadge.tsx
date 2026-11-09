import type { MedicationStatus } from "@/lib/types/medication"
import { Badge } from "@/src/components/ui/badge"

const statusConfig = {
  TAKEN: { variant: "success", label: "Đã uống" },
  PENDING: { variant: "pending", label: "Chưa ghi nhận" },
  SKIPPED: { variant: "warning", label: "Đã bỏ qua" },
  MISSED: { variant: "destructive", label: "Đã bỏ lỡ" },
} as const

export function MedicationStatusBadge({
  status,
}: {
  status: MedicationStatus
}) {
  const config = statusConfig[status]
  return (
    <Badge variant={config.variant} className="shrink-0">
      {config.label}
    </Badge>
  )
}
