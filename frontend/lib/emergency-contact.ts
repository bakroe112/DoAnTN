import type { ElderlyProfile } from "@/lib/types/care-group"

export function dialablePhone(value: string): string | null {
  const number = value.trim().replace(/[\s().-]/g, "")
  return /^\+?\d{7,15}$/.test(number) ? number : null
}

export function emergencyContact(profile?: ElderlyProfile | null) {
  const text = profile?.emergency_contact?.trim() ?? ""
  const storedPhone = profile?.emergency_contact_phone
  if (storedPhone != null) return { name: text, phone: storedPhone.trim() }

  if (dialablePhone(text)) return { name: "", phone: text }

  //  Separate legacy entries when a name is followed by one clearly delimited phone number.
  const legacy = text.match(/^([^\d]+?)\s*(?:[:\u2013\u2014-]|\s)\s*(\+?\d[\d ().-]*)$/)
  if (legacy && dialablePhone(legacy[2])) {
    return { name: legacy[1].trim(), phone: legacy[2].trim() }
  }
  return { name: text, phone: "" }
}
