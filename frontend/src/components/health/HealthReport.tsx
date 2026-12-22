import type { ElderlyProfile } from "@/lib/types/care-group"
import type { HealthRecord } from "@/lib/types/health"
import type { Medication } from "@/lib/types/medication"
import { personalDetails } from "@/src/components/elderly/elderly-profile-details"
import { emergencyContactDetails } from "@/src/components/elderly/EmergencyContactDetails"
import { DetailsList } from "@/src/components/ui/details-list"
import { allergyLabels } from "./AllergyEditor"
import { conditionLabels } from "./ConditionEditor"
import { HealthReportMedications } from "./HealthReportMedications"
import { healthDetails, healthFieldGroups } from "./health-fields"
import styles from "./health-report.module.css"

const reportDate = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

export function HealthReport({
  profile,
  health,
  medications,
  preparedAt,
  print = false,
}: {
  profile: ElderlyProfile
  health: HealthRecord
  medications: Medication[]
  preparedAt: Date
  print?: boolean
}) {
  const record = health.profile
  const knownAllergies = record.allergy_status === "known"
  const Title = print ? "h1" : "h3"
  const Heading = print ? "h2" : "h4"

  return (
    <article className={styles.report}>
      <header className={styles.reportHeader}>
        <Title className={styles.title}>Bản tóm tắt hồ sơ sức khỏe</Title>
        <p className={styles.timestamp}>
          Lập lúc {reportDate.format(preparedAt)}
        </p>
        <p className={styles.patient}>{profile.full_name}</p>
        <DetailsList
          layout="list"
          className={styles.demographics}
          items={[
            ...personalDetails(profile),
            ...emergencyContactDetails(profile, print),
          ]}
        />
        <p className={styles.source}>
          Dữ liệu từ nhóm chăm sóc.{" "}
          {record.updated_at
            ? `Hồ sơ sức khỏe cập nhật lúc ${reportDate.format(new Date(record.updated_at))} bởi ${record.updater_name || "thành viên nhóm chăm sóc"}.`
            : "Hồ sơ sức khỏe chưa được cập nhật."}
        </p>
      </header>

      <section className={styles.section}>
        <Heading>Dị ứng và phản ứng thuốc</Heading>
        {knownAllergies && record.allergies.length ? (
          <table
            className={styles.table}
            aria-label="Dị nguyên và phản ứng đã ghi nhận"
          >
            <thead>
              <tr>
                <th scope="col" className={styles.allergen}>
                  Dị nguyên / thuốc
                </th>
                <th scope="col">Phản ứng</th>
                <th scope="col" className={styles.allergySeverity}>
                  Mức độ
                </th>
              </tr>
            </thead>
            <tbody>
              {record.allergies.map((allergy, index) => (
                <tr key={index}>
                  <th scope="row">{allergy.name}</th>
                  <td className="whitespace-pre-wrap">
                    {allergy.reaction || "Chưa cập nhật phản ứng"}
                  </td>
                  <td className="tabular-nums">
                    {allergy.severity
                      ? `${allergy.severity}/5 sao`
                      : "Chưa đánh giá"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>
            {knownAllergies
              ? "Chưa cập nhật chi tiết dị ứng."
              : allergyLabels[record.allergy_status]}
          </p>
        )}
      </section>

      <section className={styles.section}>
        <Heading>Bệnh lý và bệnh nền</Heading>
        {health.conditions.length ? (
          <table className={styles.table} aria-label="Bệnh lý đã ghi nhận">
            <thead>
              <tr>
                <th scope="col">Bệnh lý / ghi chú</th>
                <th scope="col" className={styles.conditionStatus}>
                  Tình trạng
                </th>
                <th scope="col" className={styles.conditionDate}>
                  Ngày phát hiện
                </th>
              </tr>
            </thead>
            <tbody>
              {health.conditions.map((condition) => (
                <tr key={condition.id}>
                  <th scope="row">
                    {condition.name}
                    {condition.is_chronic && (
                      <p className={styles.meta}>Bệnh mạn tính</p>
                    )}
                    {condition.notes && (
                      <p className={styles.cellNote}>{condition.notes}</p>
                    )}
                  </th>
                  <td>{conditionLabels[condition.status]}</td>
                  <td className="tabular-nums">
                    {condition.diagnosed_on?.split("-").reverse().join("/") ||
                      "Chưa cập nhật"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Chưa ghi nhận bệnh lý trong hồ sơ.</p>
        )}
      </section>

      <HealthReportMedications
        medications={medications}
        preparedAt={preparedAt}
        heading={Heading}
      />

      <section className={styles.section}>
        <Heading>Tiền sử</Heading>
        <DetailsList
          layout="list"
          className={styles.details}
          items={healthDetails(record, healthFieldGroups.history.keys)}
        />
      </section>

      <section className={styles.section}>
        <Heading>Sinh hoạt và chăm sóc</Heading>
        <DetailsList
          layout="list"
          className={styles.details}
          items={[
            ...healthDetails(record, healthFieldGroups.lifestyle.keys),
            { label: "Thói quen hằng ngày", value: profile.daily_habits },
            { label: "Ghi chú chung", value: profile.notes },
          ]}
        />
        <DetailsList
          layout="list"
          className={styles.careNotes}
          items={healthDetails(record, healthFieldGroups.care.keys)}
        />
      </section>
    </article>
  )
}
