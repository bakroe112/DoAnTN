import {
  BloodPressureIcon,
  DropletIcon,
  Pulse01Icon,
  RulerIcon,
  ThermometerIcon,
  WeightScale01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { HealthMeasurements } from "@/lib/types/health"
import { PageHeader } from "@/src/components/ui/page-header"

const measurementFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
})

export function HealthMeasurementsSummary({
  measurements,
}: {
  measurements: HealthMeasurements
}) {
  const {
    blood_pressure_systolic: systolic,
    blood_pressure_diastolic: diastolic,
    temperature_c,
    pulse_bpm,
    capillary_glucose_mmol_l,
    weight_kg,
    height_cm,
  } = measurements

  const items = [
    {
      label: "Huyết áp",
      icon: BloodPressureIcon,
      value: systolic == null || diastolic == null ? null : `${systolic}/${diastolic}`,
      unit: "mmHg",
    },
    { label: "Nhiệt độ", icon: ThermometerIcon, value: temperature_c, unit: "°C" },
    { label: "Nhịp tim", icon: Pulse01Icon, value: pulse_bpm, unit: "nhịp/phút" },
    {
      label: "Đường huyết mao mạch",
      icon: DropletIcon,
      value: capillary_glucose_mmol_l,
      unit: "mmol/L",
    },
    { label: "Cân nặng", icon: WeightScale01Icon, value: weight_kg, unit: "kg" },
    { label: "Chiều cao", icon: RulerIcon, value: height_cm, unit: "cm" },
  ]

  return (
    <section className="min-w-0 space-y-4 px-4 py-3 sm:px-5">
      <PageHeader as="h3" title="Chỉ số sức khỏe" />
      <div
        role="region"
        aria-label="Danh sách chỉ số sức khỏe"
        tabIndex={0}
        className="max-w-full overflow-x-auto rounded-sm pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
      >
        <dl className="grid grid-cols-[repeat(6,minmax(7.25rem,1fr))] gap-x-4">
          {items.map(({ label, icon, value, unit }) => (
            <div key={label} className="flex min-w-0 flex-col gap-1">
              <dt className="flex flex-1 flex-col items-start gap-1.5 text-meta font-medium wrap-anywhere text-muted-foreground">
                <HugeiconsIcon icon={icon} aria-hidden="true" className="size-5 text-brand-ink" />
                {label}
              </dt>
              <dd className="flex flex-wrap items-baseline gap-x-1.5 wrap-anywhere">
                {value == null ? (
                  <span className="text-meta text-muted-foreground">Chưa cập nhật</span>
                ) : (
                  <>
                    <span className="text-xl font-semibold text-foreground tabular-nums">
                      {typeof value === "number" ? measurementFormat.format(value) : value}
                    </span>{" "}
                    <span className="text-meta text-muted-foreground">{unit}</span>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
