import type { MedicationPhase, MedicationUseMode } from "@/lib/types/medication"
import { phasePeriod } from "@/lib/medication-plan"
import { cn } from "@/lib/utils"
import { DetailsList } from "@/src/components/ui/details-list"
import { EmptyState } from "@/src/components/ui/resource-state"

const week = [
  ["monday", "T2", "Thứ hai"],
  ["tuesday", "T3", "Thứ ba"],
  ["wednesday", "T4", "Thứ tư"],
  ["thursday", "T5", "Thứ năm"],
  ["friday", "T6", "Thứ sáu"],
  ["saturday", "T7", "Thứ bảy"],
  ["sunday", "CN", "Chủ nhật"],
] as const

function Weekdays({ days }: { days: string[] }) {
  return (
    <ul aria-label="Ngày uống trong tuần" className="flex flex-wrap gap-1">
      {week.map(([key, short, label]) => {
        const selected = days.includes(key)
        return (
          <li
            key={key}
            className={cn(
              "text-meta inline-flex min-w-7 items-center justify-center rounded px-1 py-1",
              selected
                ? "bg-brand-soft font-semibold text-brand-ink"
                : "bg-surface-secondary text-muted-foreground line-through"
            )}
          >
            <span aria-hidden="true">{short}</span>
            <span className="sr-only">
              {label}
              {selected ? " có lịch" : " không có lịch"}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function MedicationPlanPreview({
  phases,
  mode,
}: {
  phases: MedicationPhase[]
  mode: MedicationUseMode
}) {
  if (!phases.length)
    return <EmptyState description="Chưa cập nhật giai đoạn dùng thuốc." />
  return (
    <ol className="space-y-4 border-l pl-4 text-sm">
      {phases.map((phase, index) => (
        <li
          key={phase.id ?? index}
          className="relative min-w-0 break-inside-avoid space-y-2.5"
        >
          <span
            aria-hidden="true"
            className="absolute top-2 -left-[21px] size-2.5 rounded-full border-2 border-card bg-brand-ink print:hidden"
          />
          <div>
            <p className="font-semibold">Giai đoạn {index + 1}</p>
            <p className="text-meta text-muted-foreground tabular-nums">
              {phasePeriod(phase)}
            </p>
          </div>
          {mode === "scheduled" ? (
            <ul className="divide-y rounded-lg bg-surface-secondary px-3">
              {phase.schedules.map((slot, slotIndex) => (
                <li key={slot.id ?? slotIndex} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-base font-semibold tabular-nums">
                      {slot.time}
                    </span>
                    <span className="min-w-0 font-medium wrap-anywhere">
                      {slot.dosage || "Chưa nhập liều"}
                    </span>
                  </div>
                  <Weekdays days={slot.days} />
                  {slot.instructions && (
                    <p className="wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                      {slot.instructions}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <DetailsList
              items={[
                {
                  label: "Điều kiện dùng",
                  value: phase.condition || "Chưa nhập điều kiện",
                },
                {
                  label: "Liều mỗi lần",
                  value: phase.dosage || "Chưa nhập liều",
                  numeric: true,
                },
                ...(phase.max_doses_per_day != null
                  ? [
                      {
                        label: "Tối đa mỗi ngày",
                        value: `${phase.max_doses_per_day} lần`,
                        numeric: true,
                      },
                    ]
                  : []),
                ...(phase.min_interval_hours != null
                  ? [
                      {
                        label: "Khoảng cách tối thiểu",
                        value: `${phase.min_interval_hours} giờ`,
                        numeric: true,
                      },
                    ]
                  : []),
                ...(phase.instructions
                  ? [{ label: "Hướng dẫn", value: phase.instructions }]
                  : []),
              ]}
            />
          )}
        </li>
      ))}
    </ol>
  )
}
