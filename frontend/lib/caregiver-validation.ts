import { UserFacingError } from "@/lib/utils/error-message"
import type { CaregiverProfileDraft, CertificateDraft } from "./types/caregiver"

export const DOCUMENT_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp"

export function validateCaregiverProfile(
  draft: CaregiverProfileDraft
): CaregiverProfileDraft {
  if (
    !Number.isInteger(draft.years_experience) ||
    draft.years_experience < 0 ||
    draft.years_experience > 32767
  )
    throw new UserFacingError("Số năm kinh nghiệm phải là số nguyên từ 0 đến 32767")
  return {
    introduction: draft.introduction.trim(),
    years_experience: draft.years_experience,
    experience_description: draft.experience_description.trim(),
    skills: [
      ...new Set(draft.skills.map((skill) => skill.trim()).filter(Boolean)),
    ],
  }
}

function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  )
}

export function validateCertificate(draft: CertificateDraft): CertificateDraft {
  if (!draft.name.trim()) throw new UserFacingError("Vui lòng nhập tên chứng chỉ")
  if (
    (draft.issued_on && !validDate(draft.issued_on)) ||
    (draft.expires_on && !validDate(draft.expires_on))
  )
    throw new UserFacingError("Ngày chứng chỉ không hợp lệ")
  if (draft.issued_on && draft.expires_on && draft.expires_on < draft.issued_on)
    throw new UserFacingError("Ngày hết hạn phải từ ngày cấp trở đi")
  return {
    name: draft.name.trim(),
    issuer: draft.issuer.trim(),
    issued_on: draft.issued_on,
    expires_on: draft.expires_on,
  }
}

export function validateDocument(file: Pick<File, "size" | "type">) {
  if (!Object.hasOwn(DOCUMENT_TYPES, file.type))
    throw new UserFacingError("Chỉ nhận tệp PDF, JPG, PNG hoặc WEBP")
  if (file.size <= 0 || file.size > DOCUMENT_MAX_BYTES)
    throw new UserFacingError("Tệp phải có dung lượng lớn hơn 0 và không quá 10 MB")
  return DOCUMENT_TYPES[file.type as keyof typeof DOCUMENT_TYPES]
}
