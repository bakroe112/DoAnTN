import type { MedicationPhase, MedicationUseMode } from "@/lib/types/medication"
import { phasePeriod } from "@/lib/medication-plan"

const dayLabels: Record<string, string> = {
  monday: "T2",
  tuesday: "T3",
  wednesday: "T4",
  thursday: "T5",
  friday: "T6",
  saturday: "T7",
  sunday: "CN",
}

export function MedicationPlanPreview({
  phases,
  mode,
}: {
  phases: MedicationPhase[]
  mode: MedicationUseMode
}) {
  return (
    <div className="space-y-3 text-sm">
      {phases.map((phase, index) => (
        <section
          key={index}
          className="break-inside-avoid rounded-lg border p-3"
        >
          <h4 className="font-medium">
            Giai đoạn {index + 1}: {phasePeriod(phase)}
          </h4>
          {mode === "scheduled" ? (
            <ul className="mt-2 space-y-1">
              {phase.schedules.map((slot, i) => (
                <li key={i}>
                  <strong>{slot.time}</strong> -{" "}
                  {slot.dosage || "Chưa nhập liều"} -{" "}
                  {slot.days.map((d) => dayLabels[d]).join(", ")}
                  {slot.instructions && (
                    <p className="whitespace-pre-wrap text-muted-foreground">
                      {slot.instructions}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 space-y-1">
              <p>Khi cần: {phase.condition || "Chưa nhập điều kiện"}</p>
              <p>Liều mỗi lần: {phase.dosage || "Chưa nhập liều"}</p>
              {phase.max_doses_per_day !== null && (
                <p>Tối đa {phase.max_doses_per_day} lần / ngày</p>
              )}
              {phase.min_interval_hours !== null && (
                <p>Cách nhau ít nhất {phase.min_interval_hours} giờ</p>
              )}
              {phase.instructions && (
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {phase.instructions}
                </p>
              )}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
