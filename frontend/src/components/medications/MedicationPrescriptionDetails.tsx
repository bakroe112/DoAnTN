import type { Medication } from "@/lib/types/medication"
import { DetailsList } from "@/src/components/ui/details-list"

export function MedicationPrescriptionDetails({
  medication: { doctor, facility, prescribed_on },
}: {
  medication: Pick<Medication, "doctor" | "facility" | "prescribed_on">
}) {
  if (!doctor && !facility && !prescribed_on) return null

  return (
    <section className="space-y-3 border-t pt-3">
      <h3 className="text-sm font-semibold">Thông tin kê đơn</h3>
      <DetailsList
        items={[
          { label: "Bác sĩ kê đơn", value: doctor },
          { label: "Cơ sở", value: facility },
          {
            label: "Ngày kê đơn",
            value: prescribed_on?.split("-").reverse().join("/"),
            numeric: true,
          },
        ]}
      />
    </section>
  )
}
