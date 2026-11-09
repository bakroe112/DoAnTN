import type { ElderlyProfile } from "@/lib/types/care-group"
import { DetailsList } from "@/src/components/ui/details-list"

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
  ] as const
  return (
    <DetailsList items={rows.map(([label, value]) => ({ label, value }))} />
  )
}
