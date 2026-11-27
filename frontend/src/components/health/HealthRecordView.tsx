import {
  Activity01Icon,
  BookOpen01Icon,
  Note01Icon,
} from "@hugeicons/core-free-icons"
import type { HealthProfile, HealthRecord } from "@/lib/types/health"
import { cn } from "@/lib/utils"
import { Badge } from "@/src/components/ui/badge"
import { Card } from "@/src/components/ui/card"
import { DetailsList } from "@/src/components/ui/details-list"
import { PageHeader } from "@/src/components/ui/page-header"
import { EmptyState } from "@/src/components/ui/resource-state"
import { Callout } from "@/src/components/shared/callout"
import { IconTile } from "@/src/components/shared/icon-tile"
import { conditionLabels } from "./ConditionEditor"
import { allergyLabels } from "./AllergyEditor"
import { fieldsFor, healthFieldGroups } from "./health-fields"

const conditionTones = {
  active: "warning",
  controlled: "success",
  resolved: "pending",
} as const

function healthDetails(
  profile: HealthProfile,
  keys: Parameters<typeof fieldsFor>[0]
) {
  return fieldsFor(keys).map(([key, label]) => ({ label, value: profile[key] }))
}

export function HealthRecordView({ record }: { record: HealthRecord }) {
  const { profile, conditions } = record
  const known = profile.allergy_status === "known"
  return (
    <div className="space-y-5">
      <Callout
        title={
          <h3 className="text-base font-semibold">Dị ứng và phản ứng thuốc</h3>
        }
        tone={
          known
            ? "danger"
            : profile.allergy_status === "none"
              ? "success"
              : "info"
        }
      >
        <p>{allergyLabels[profile.allergy_status]}</p>
        {known &&
          (profile.allergies.length ? (
            <ul
              className={cn(
                "grid gap-2",
                profile.allergies.length > 1 && "sm:grid-cols-2"
              )}
            >
              {profile.allergies.map((allergy, index) => (
                <li key={index} className="rounded-lg bg-card px-3 py-2.5">
                  <p className="font-semibold">{allergy.name}</p>
                  <p className="whitespace-pre-wrap text-foreground">
                    {allergy.reaction || "Chưa cập nhật phản ứng"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa cập nhật chi tiết dị ứng.</p>
          ))}
      </Callout>

      <div className="health-grid grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader
            as="h3"
            title="Bệnh lý và bệnh nền"
            leading={<IconTile icon={Activity01Icon} />}
          />
          {conditions.length ? (
            <ul className="divide-y border-t">
              {conditions.map((condition) => (
                <li key={condition.id} className="space-y-2 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <h4 className="min-w-0 font-semibold wrap-anywhere">
                      {condition.name}
                    </h4>
                    <Badge variant={conditionTones[condition.status]}>
                      {conditionLabels[condition.status]}
                    </Badge>
                  </div>
                  {(condition.is_chronic || condition.diagnosed_on) && (
                    <p className="text-meta text-muted-foreground tabular-nums">
                      {condition.is_chronic && "Bệnh nền / mạn tính"}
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
            <EmptyState description="Chưa ghi nhận bệnh lý trong hồ sơ." />
          )}
        </Card>

        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader
            as="h3"
            title={healthFieldGroups.care.label}
            leading={<IconTile icon={Note01Icon} tone="info" />}
          />
          {profile.care_notes?.trim() ? (
            <p className="text-body rounded-xl bg-info-soft p-4 wrap-anywhere whitespace-pre-wrap">
              {profile.care_notes}
            </p>
          ) : (
            <EmptyState description="Chưa cập nhật ghi chú chăm sóc." />
          )}
        </Card>
      </div>

      <div className="health-grid grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader
            as="h3"
            title={healthFieldGroups.history.label}
            leading={<IconTile icon={BookOpen01Icon} tone="neutral" />}
          />
          <DetailsList
            layout="list"
            className="divide-y [&>div]:pb-3 [&>div:last-child]:pb-0"
            items={healthDetails(profile, healthFieldGroups.history.keys)}
          />
        </Card>
        <Card className="space-y-4 p-4 sm:p-5">
          <PageHeader
            as="h3"
            title={healthFieldGroups.lifestyle.label}
            leading={<IconTile icon={Activity01Icon} tone="info" />}
          />
          <DetailsList
            className="gap-2 lg:grid-cols-3 [&>div]:rounded-xl [&>div]:bg-surface-secondary [&>div]:p-3"
            valueClassName="text-body font-medium tabular-nums"
            items={healthDetails(profile, healthFieldGroups.lifestyle.keys)}
          />
        </Card>
      </div>

      <p className="text-meta wrap-anywhere text-muted-foreground tabular-nums">
        {profile.updated_at
          ? `Cập nhật bởi ${profile.updater_name || "Thành viên"} lúc ${new Date(profile.updated_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
          : "Hồ sơ sức khỏe chưa được cập nhật"}
      </p>
    </div>
  )
}
