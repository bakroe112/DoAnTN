import type { ElderlyProfile } from "@/lib/types/care-group"

export function ElderlyInfo({ profile }: { profile: ElderlyProfile }) {
  const genders: Record<string, string> = {
    male: "Nam",
    female: "Nữ",
    other: "Khác",
  }
  const rows = [
    ["Họ tên", profile.full_name],
    ["Ngày sinh", profile.date_of_birth?.split("-").reverse().join("/")],
    ["Giới tính", genders[profile.gender] || profile.gender],
    ["Điện thoại", profile.phone],
    ["Địa chỉ", profile.address],
    ["Liên lạc khẩn cấp", profile.emergency_contact],
    ["Ghi chú", profile.notes],
  ]
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="font-medium">{label}</dt>
          <dd className="mt-1 break-words whitespace-pre-wrap text-muted-foreground">
            {value || "Chưa cập nhật"}
          </dd>
        </div>
      ))}
    </dl>
  )
}
