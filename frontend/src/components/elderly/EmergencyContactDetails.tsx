import { dialablePhone, emergencyContact } from "@/lib/emergency-contact"
import type { ElderlyProfile } from "@/lib/types/care-group"

export function emergencyContactDetails(profile: ElderlyProfile, print = false) {
  const { name, phone } = emergencyContact(profile)
  const number = dialablePhone(phone)

  return [
    { label: "Tên người liên hệ", value: name },
    {
      label: "Số điện thoại liên hệ khẩn cấp",
      value: number && !print ? (
        <a className="text-primary underline" href={`tel:${number}`}>
          {phone}
        </a>
      ) : phone,
      numeric: true,
    },
  ]
}
