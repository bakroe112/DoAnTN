import { MailRemove01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { CareGroupInvitation } from "@/lib/types/care-group"
import { Badge } from "@/src/components/ui/badge"
import { EmptyState } from "@/src/components/ui/resource-state"

const labels = {
  pending: "Đang chờ",
  accepted: "Đã chấp nhận",
  expired: "Đã hết hạn",
  revoked: "Đã thu hồi",
}

export function InvitationList({
  invitations,
  now,
  busy,
  onRevoke,
}: {
  invitations: CareGroupInvitation[]
  now: number
  busy: boolean
  onRevoke: (id: string) => void
}) {
  if (!invitations.length)
    return <EmptyState description="Chưa có lời mời nào." />
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Lời mời của nhóm</h3>
      {invitations.map((invitation) => {
        const status =
          invitation.status === "pending" &&
          Date.parse(invitation.expires_at) <= now
            ? "expired"
            : invitation.status
        return (
          <div
            key={invitation.id}
            role="article"
            aria-label={invitation.email}
            className="flex flex-wrap items-center justify-between gap-3 card-background rounded-card border border-border bg-card p-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium break-all">
                {invitation.email}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{labels[status]}</Badge>
                <span className="text-xs text-muted-foreground">
                  Hết hạn:{" "}
                  {new Date(invitation.expires_at).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </div>
            {status === "pending" && (
              <IconButton
                variant="destructive-outline"
                size="icon-sm"
                disabled={busy}
                onClick={() => onRevoke(invitation.id)}
                icon={MailRemove01Icon}
                label="Thu hồi lời mời"
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
