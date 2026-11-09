import type { HealthRecord } from "@/lib/types/health"
import { healthTextFields } from "@/lib/services/health"
import { conditionLabels } from "./ConditionEditor"
import { allergyLabels } from "./AllergyEditor"

export function HealthRecordView({ record }: { record: HealthRecord }) {
  const { profile, conditions } = record
  return (
    <div className="space-y-6 break-words">
      <section className="space-y-3">
        <h3 className="font-semibold">Bệnh lý và bệnh nền</h3>
        {!conditions.length && (
          <p className="text-sm text-muted-foreground">Chưa cập nhật</p>
        )}
        {conditions.map((c) => (
          <article key={c.id} className="rounded-xl border p-3 text-sm">
            <p className="font-medium">
              {c.name}
              {c.is_chronic && " (Bệnh nền / mạn tính)"}
            </p>
            <p>{conditionLabels[c.status]}</p>
            {c.diagnosed_on && (
              <p>Phát hiện: {c.diagnosed_on.split("-").reverse().join("/")}</p>
            )}
            {c.notes && <p className="whitespace-pre-wrap">{c.notes}</p>}
          </article>
        ))}
      </section>
      <section className="space-y-2">
        <h3 className="font-semibold">Dị ứng và phản ứng thuốc</h3>
        <p className="text-sm">{allergyLabels[profile.allergy_status]}</p>
        {profile.allergy_status === "known" &&
          profile.allergies.map((a, i) => (
            <p
              key={i}
              className="rounded-lg border border-destructive/40 p-3 text-sm"
            >
              <strong>{a.name}</strong>:{" "}
              {a.reaction || "Chưa cập nhật phản ứng"}
            </p>
          ))}
      </section>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {healthTextFields.map(([key, label]) => (
          <div key={key}>
            <dt className="font-medium">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-muted-foreground">
              {profile[key] || "Chưa cập nhật"}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        {profile.updated_at
          ? `Cập nhật bởi ${profile.updater_name || "Thành viên"} lúc ${new Date(profile.updated_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
          : "Hồ sơ sức khỏe chưa được cập nhật"}
      </p>
    </div>
  )
}
