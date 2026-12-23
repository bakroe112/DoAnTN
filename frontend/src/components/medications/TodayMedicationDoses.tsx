import { Calendar03Icon } from "@hugeicons/core-free-icons"
import type { ScheduledDose } from "@/lib/types/medication"
import { isDoseOverdue } from "@/lib/medication-doses"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { PageHeader } from "@/src/components/ui/page-header"
import { EmptyState } from "@/src/components/ui/resource-state"
import { Disclosure } from "@/src/components/shared/disclosure"
import { IconTile } from "@/src/components/shared/icon-tile"
import { MedicationStatusBadge } from "./MedicationStatusBadge"

interface Props {
  doses: ScheduledDose[]
  now: Date
  onRecord: (dose: ScheduledDose) => void
}

function DoseList({ doses, now, onRecord }: Props) {
  return (
    <ul className="divide-y border-t">
      {doses.map((dose) => (
        <li
          key={`${dose.medication_id}:${dose.schedule_id}:${dose.scheduled_time}`}
          className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 py-3 lg:grid-cols-[5.25rem_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4"
        >
          <time
            dateTime={dose.scheduled_time}
            className="rounded-lg bg-surface-secondary px-2.5 py-2 text-center text-lg font-semibold tracking-tight tabular-nums in-[.medications-page]:bg-brand-soft in-[.medications-page]:text-brand-ink"
          >
            {dose.time}
          </time>
          <div className="min-w-0 space-y-1">
            <p className="font-semibold wrap-anywhere">
              {dose.medication_name}
            </p>
            <p className="text-sm font-medium wrap-anywhere tabular-nums">
              {dose.dosage || "Chưa cập nhật liều"}
            </p>
            {dose.package_contents && (
              <p className="text-sm wrap-anywhere whitespace-pre-wrap">{dose.package_contents}</p>
            )}
            {dose.instructions && (
              <p className="text-sm wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                {dose.instructions}
              </p>
            )}
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:justify-end">
            {isDoseOverdue(dose, now) ? (
              <p className="text-meta font-medium text-warning-ink">
                Quá giờ, chưa xác nhận
              </p>
            ) : (
              <MedicationStatusBadge status={dose.status} />
            )}
            <Button
              size="lg"
              variant={dose.status === "PENDING" ? "default" : "outline"}
              onClick={() => onRecord(dose)}
              aria-label={`${dose.status === "PENDING" ? "Ghi nhận" : "Cập nhật"} ${dose.medication_name} lúc ${dose.time}`}
            >
              {dose.status === "PENDING"
                ? "Ghi nhận liều"
                : "Cập nhật trạng thái"}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function TodayMedicationDoses({ doses, now, onRecord }: Props) {
  const pending = doses.filter((dose) => dose.status === "PENDING")
  const recorded = doses.filter((dose) => dose.status !== "PENDING")
  return (
    <Card className="space-y-3 p-4 sm:p-5">
      <PageHeader
        as="h3"
        title="Lịch uống hôm nay"
        metadata={
          doses.length > 0
            ? `${pending.length} liều cần ghi nhận · Giờ Việt Nam`
            : undefined
        }
        leading={<IconTile icon={Calendar03Icon} />}
      />
      {!doses.length && (
        <EmptyState description="Hôm nay không có liều theo lịch." />
      )}
      {pending.length > 0 && (
        <DoseList doses={pending} now={now} onRecord={onRecord} />
      )}
      {recorded.length > 0 && (
        <Disclosure label={`Các liều đã có trạng thái (${recorded.length})`}>
          <DoseList doses={recorded} now={now} onRecord={onRecord} />
        </Disclosure>
      )}
    </Card>
  )
}
