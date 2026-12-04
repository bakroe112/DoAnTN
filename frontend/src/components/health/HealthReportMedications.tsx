import {
  phasePeriod,
  planAt,
  treatmentLabels,
  treatmentStatus,
} from "@/lib/medication-plan"
import { weekdays } from "@/lib/medication-validation"
import type { Medication, MedicationPhase } from "@/lib/types/medication"
import { DetailsList } from "@/src/components/ui/details-list"
import styles from "./health-report.module.css"

const dayLabels = ["T2", "T3", "T4", "T5", "T6", "T7", "Chủ nhật"]

function ScheduledDoses({ phase }: { phase: MedicationPhase }) {
  if (!phase.schedules.length) return <p>Chưa cập nhật giờ dùng thuốc.</p>

  return (
    <table className={styles.table} aria-label="Lịch dùng thuốc theo giai đoạn">
      <thead>
        <tr>
          <th scope="col" className={styles.doseTime}>
            Giờ
          </th>
          <th scope="col" className={styles.doseDays}>
            Ngày dùng
          </th>
          <th scope="col">Liều và hướng dẫn</th>
        </tr>
      </thead>
      <tbody>
        {phase.schedules.map((slot, index) => {
          const days = weekdays.flatMap((day, i) =>
            slot.days.includes(day) ? [dayLabels[i]] : []
          )
          return (
            <tr key={slot.id ?? index}>
              <th scope="row" className="tabular-nums">
                {slot.time}
              </th>
              <td>
                {days.length === weekdays.length
                  ? "Hằng ngày"
                  : days.join(", ") || "Chưa cập nhật"}
              </td>
              <td>
                <strong>{slot.dosage || "Chưa cập nhật liều"}</strong>
                {slot.instructions && (
                  <p className={styles.cellNote}>{slot.instructions}</p>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function AsNeededDoses({ phase }: { phase: MedicationPhase }) {
  return (
    <DetailsList
      layout="list"
      className={styles.details}
      items={[
        { label: "Điều kiện dùng", value: phase.condition },
        { label: "Liều mỗi lần", value: phase.dosage, numeric: true },
        ...(phase.max_doses_per_day == null
          ? []
          : [
              {
                label: "Tối đa mỗi ngày",
                value: `${phase.max_doses_per_day} lần`,
                numeric: true,
              },
            ]),
        ...(phase.min_interval_hours == null
          ? []
          : [
              {
                label: "Khoảng cách tối thiểu",
                value: `${phase.min_interval_hours} giờ`,
                numeric: true,
              },
            ]),
        ...(phase.instructions
          ? [{ label: "Hướng dẫn", value: phase.instructions }]
          : []),
      ]}
    />
  )
}

export function HealthReportMedications({
  medications,
  preparedAt,
  heading: Heading,
}: {
  medications: Medication[]
  preparedAt: Date
  heading: "h2" | "h4"
}) {
  const visible = medications
    .map((medication) => ({
      medication,
      status: treatmentStatus(medication, preparedAt),
    }))
    .filter(({ status }) => status !== "completed" && status !== "stopped")
  const DrugHeading = Heading === "h2" ? "h3" : "h5"
  const PhaseHeading = Heading === "h2" ? "h4" : "h6"

  return (
    <section className={styles.section}>
      <Heading>Kế hoạch dùng thuốc</Heading>
      {!visible.length && <p>Chưa có kế hoạch thuốc hiện tại.</p>}
      {visible.map(({ medication, status }) => {
        const plan = planAt(medication.plans, preparedAt)
        const mode = plan?.use_mode ?? medication.use_mode
        return (
          <section key={medication.id} className={styles.medication}>
            <DrugHeading className={styles.medicationTitle}>
              {medication.name}
              {medication.strength && <span> · {medication.strength}</span>}
            </DrugHeading>
            <p className={styles.treatment}>
              <strong>{treatmentLabels[status]}</strong> ·{" "}
              {mode === "as_needed" ? "Khi cần" : "Theo lịch cố định"}
            </p>
            <DetailsList
              layout="list"
              className={styles.details}
              items={[
                { label: "Mục đích", value: medication.indication },
                ...(medication.condition_names?.length
                  ? [
                      {
                        label: "Bệnh lý liên quan",
                        value: medication.condition_names.join(", "),
                      },
                    ]
                  : []),
                { label: "Bác sĩ kê đơn", value: medication.doctor },
                { label: "Cơ sở khám chữa bệnh", value: medication.facility },
                {
                  label: "Ngày kê đơn",
                  value: medication.prescribed_on
                    ?.split("-")
                    .reverse()
                    .join("/"),
                  numeric: true,
                },
              ]}
            />
            {plan?.phases.length ? (
              plan.phases.map((phase, index) => (
                <div className={styles.phase} key={phase.id ?? index}>
                  <PhaseHeading>
                    Giai đoạn {index + 1}{" "}
                    <span className="tabular-nums">· {phasePeriod(phase)}</span>
                  </PhaseHeading>
                  {mode === "scheduled" ? (
                    <ScheduledDoses phase={phase} />
                  ) : (
                    <AsNeededDoses phase={phase} />
                  )}
                </div>
              ))
            ) : (
              <p className={styles.meta}>Chưa cập nhật giai đoạn dùng thuốc.</p>
            )}
          </section>
        )
      })}
    </section>
  )
}
