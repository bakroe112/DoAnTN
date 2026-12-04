import type { ElderlyProfile } from "@/lib/types/care-group"

const genders: Record<string, string> = {
  male: "Nam",
  female: "Nữ",
  other: "Khác",
}

export function personalDetails(profile: ElderlyProfile) {
  return [
    {
      label: "Ngày sinh",
      value: profile.date_of_birth?.split("-").reverse().join("/"),
      numeric: true,
    },
    { label: "Giới tính", value: genders[profile.gender] || profile.gender },
    { label: "Điện thoại", value: profile.phone, numeric: true },
    { label: "Địa chỉ", value: profile.address },
  ]
}
