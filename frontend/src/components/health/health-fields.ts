import { healthTextFields } from "@/lib/services/health"
import type { HealthProfile } from "@/lib/types/health"

type HealthField = (typeof healthTextFields)[number][0]

export const healthFieldGroups = {
  history: {
    label: "Tiền sử",
    keys: ["medical_history", "surgical_history", "family_history"],
  },
  lifestyle: {
    label: "Thói quen sinh hoạt",
    keys: ["diet", "exercise", "sleep", "tobacco", "alcohol"],
  },
  care: { label: "Ghi chú chăm sóc", keys: ["care_notes"] },
} satisfies Record<string, { label: string; keys: HealthField[] }>

export function fieldsFor(keys: HealthField[]) {
  return healthTextFields.filter(([key]) => keys.includes(key))
}

export function healthDetails(profile: HealthProfile, keys: HealthField[]) {
  return fieldsFor(keys).map(([key, label]) => ({ label, value: profile[key] }))
}
