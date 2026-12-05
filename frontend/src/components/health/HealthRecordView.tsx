import {
  Activity01Icon,
  Alert02Icon,
  BookOpen01Icon,
  MedicalFileIcon,
  Note01Icon,
} from "@hugeicons/core-free-icons"
import type { HealthRecord } from "@/lib/types/health"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"
import styles from "@/src/components/elderly/profile-panel.module.css"
import { Badge } from "@/src/components/ui/badge"
import { DetailsList } from "@/src/components/ui/details-list"
import { IconTile } from "@/src/components/shared/icon-tile"
import { allergyLabels } from "./AllergyEditor"
import { AllergySeverityDisplay } from "./AllergySeverity"
import { conditionLabels } from "./ConditionEditor"
import { healthDetails, healthFieldGroups } from "./health-fields"

const conditionTones = {
  active: "warning",
  controlled: "success",
  resolved: "pending",
} as const

const measurementFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
})

export function HealthRecordView({ record }: { record: HealthRecord }) {
  const { profile, conditions } = record
  const { weight_kg, height_cm, blood_pressure_systolic, blood_pressure_diastolic } =
    profile
  return (
    <div className="space-y-4">
      <ProfilePanel title="Chỉ số sức khỏe" icon={Activity01Icon}>
        <DetailsList
          className="sm:grid-cols-1 @min-[26rem]/profile-content:grid-cols-3"
          items={[
            {
              label: "Cân nặng",
              value: weight_kg == null ? null : `${measurementFormat.format(weight_kg)} kg`,
              numeric: true,
            },
            {
              label: "Chiều cao",
              value: height_cm == null ? null : `${measurementFormat.format(height_cm)} cm`,
              numeric: true,
            },
            {
              label: "Huyết áp",
              value:
                blood_pressure_systolic == null || blood_pressure_diastolic == null
                  ? null
                  : `${blood_pressure_systolic}/${blood_pressure_diastolic} mmHg`,
              numeric: true,
            },
          ]}
        />
      </ProfilePanel>
      <ProfilePanel title="Dị ứng và phản ứng thuốc" icon={MedicalFileIcon}>
        {profile.allergy_status === "known" && profile.allergies.length ? (
          <ul className="grid gap-3 @min-[28rem]/profile-content:grid-cols-2 @min-[42rem]/profile-content:grid-cols-3">
            {profile.allergies.map((allergy, index) => (
              <li
                key={index}
                className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-start gap-2.5 rounded-lg rounded-ee-2xl border border-border bg-background p-2.5 wrap-anywhere"
              >
                <IconTile
                  icon={Alert02Icon}
                  className="size-12 rounded-lg bg-linear-to-br from-brand-soft to-card"
                />
                <div className="space-y-1">
                  <h4 className="font-semibold text-foreground">
                    {allergy.name}
                  </h4>
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {allergy.reaction || "Chưa cập nhật phản ứng"}
                  </p>
                  <AllergySeverityDisplay value={allergy.severity} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {profile.allergy_status === "known"
              ? "Chưa cập nhật chi tiết dị ứng."
              : allergyLabels[profile.allergy_status]}
          </p>
        )}
      </ProfilePanel>

      <div className={styles.columns}>
        <ProfilePanel title="Bệnh lý và bệnh nền" icon={Activity01Icon}>
          {conditions.length ? (
            <ul className="-my-2 divide-y">
              {conditions.map((condition) => (
                <li key={condition.id} className="space-y-1.5 py-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
                    <h4 className="min-w-0 font-semibold wrap-anywhere">
                      {condition.name}
                    </h4>
                    <Badge variant={conditionTones[condition.status]}>
                      {conditionLabels[condition.status]}
                    </Badge>
                  </div>
                  {(condition.is_chronic || condition.diagnosed_on) && (
                    <p className="text-meta text-muted-foreground tabular-nums">
                      {condition.is_chronic && "Bệnh mạn tính"}
                      {condition.is_chronic && condition.diagnosed_on && " · "}
                      {condition.diagnosed_on &&
                        `Phát hiện ${condition.diagnosed_on.split("-").reverse().join("/")}`}
                    </p>
                  )}
                  {condition.notes && (
                    <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                      {condition.notes}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Chưa ghi nhận bệnh lý trong hồ sơ.
            </p>
          )}
        </ProfilePanel>
        <ProfilePanel
          title={healthFieldGroups.history.label}
          icon={BookOpen01Icon}
        >
          <DetailsList
            layout="list"
            className={styles.fields}
            items={healthDetails(profile, healthFieldGroups.history.keys)}
          />
        </ProfilePanel>
        <ProfilePanel
          title={healthFieldGroups.lifestyle.label}
          icon={Activity01Icon}
        >
          <DetailsList
            layout="list"
            className={styles.fields}
            items={healthDetails(profile, healthFieldGroups.lifestyle.keys)}
          />
        </ProfilePanel>
        <ProfilePanel title={healthFieldGroups.care.label} icon={Note01Icon}>
          <p className="text-body wrap-anywhere whitespace-pre-wrap">
            {profile.care_notes?.trim() || "Chưa cập nhật ghi chú chăm sóc."}
          </p>
        </ProfilePanel>
      </div>

      <p className="text-meta wrap-anywhere text-muted-foreground tabular-nums">
        {profile.updated_at
          ? `Cập nhật bởi ${profile.updater_name || "Thành viên"} lúc ${new Date(profile.updated_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
          : "Hồ sơ sức khỏe chưa được cập nhật"}
      </p>
    </div>
  )
}
