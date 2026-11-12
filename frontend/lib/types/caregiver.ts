export type AccountRole = "caregiver" | "owner"

export interface CaregiverProfile {
  user_id: string
  introduction: string
  years_experience: number
  experience_description: string
  skills: string[]
  created_at: string
  updated_at: string
}

export type CaregiverProfileDraft = Pick<
  CaregiverProfile,
  "introduction" | "years_experience" | "experience_description" | "skills"
>

export interface CaregiverCertificate {
  id: string
  user_id: string
  name: string
  issuer: string
  issued_on: string | null
  expires_on: string | null
  storage_path: string
  file_name: string
  mime_type: string
  file_size: number
  deleting: boolean
  created_at: string
  updated_at: string
}

export type CertificateDraft = Pick<
  CaregiverCertificate,
  "name" | "issuer" | "issued_on" | "expires_on"
>

export interface CaregiverDetails {
  profile: CaregiverProfile | null
  certificates: CaregiverCertificate[]
}
