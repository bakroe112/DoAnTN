import type { InvitationDetails } from "../types/care-group"

export type InvitationState =
  "revoked" | "accepted" | "expired" | "not_auth" | "pending" | "wrong_email"

export function invitationState(
  invitation: InvitationDetails,
  email: string | undefined,
  now = Date.now()
): InvitationState {
  if (invitation.status === "revoked") return "revoked"
  if (invitation.status === "accepted") return "accepted"
  if (
    invitation.status === "expired" ||
    Date.parse(invitation.expires_at) <= now
  )
    return "expired"
  if (!email) return "not_auth"
  return email.trim().toLowerCase() === invitation.email.trim().toLowerCase()
    ? "pending"
    : "wrong_email"
}
