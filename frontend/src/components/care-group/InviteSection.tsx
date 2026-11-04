"use client"

//  InviteSection - tao invitation + hien thi pending invitations + share link

import { useState } from "react"
import type { CareGroupInvitation } from "@/lib/types/care-group"
import {
  createInvitation,
  getGroupInvitations,
  revokeInvitation,
  buildInvitationLink,
} from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { Badge } from "@/src/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Mail01Icon,
  Link02Icon,
  Copy01Icon,
  Cancel01Icon,
  Add01Icon,
} from "@hugeicons/core-free-icons"

interface InviteSectionProps {
  groupId: string
  invitations: CareGroupInvitation[]
  onRefresh: () => void
}

export function InviteSection({
  groupId,
  invitations,
  onRefresh,
}: InviteSectionProps) {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successLink, setSuccessLink] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function handleInvite() {
    if (!email.trim()) return
    setError(null)
    setSuccessLink(null)
    setLoading(true)
    try {
      const token = await createInvitation(groupId, email.trim())
      const link = buildInvitationLink(token)
      setSuccessLink(link)
      setEmail("")
      onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Khong the tao loi moi")
    } finally {
      setLoading(false)
    }
  }

  async function handleRevoke(invitationId: string) {
    if (!confirm("Thu hoi loi moi nay?")) return
    try {
      await revokeInvitation(invitationId)
      onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Khong the thu hoi")
    }
  }

  async function copyLink(link: string, id: string) {
    try {
      await navigator.clipboard.writeText(link)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      //  Clipboard may not be available
    }
  }

  const pendingInvitations = invitations.filter(
    (inv) => inv.status === "pending"
  )

  return (
    <div className="flex flex-col gap-4">
      {/*  Create invitation */}
      <div className="flex flex-col gap-2">
        <Label>Moi thanhVien moi</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <HugeiconsIcon
              icon={Mail01Icon}
              className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
            />
            <Input
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-9"
              disabled={loading}
            />
          </div>
          <Button onClick={handleInvite} disabled={loading || !email.trim()}>
            <HugeiconsIcon icon={Add01Icon} className="size-4" />
            {loading ? "Dang gui..." : "Moi"}
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      {/*  Success link */}
      {successLink && (
        <div className="rounded-xl border border-border bg-accent p-3">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={Link02Icon}
              className="size-4 text-primary shrink-0"
            />
            <p className="text-sm font-medium text-foreground">
              Link loi moi da tao
            </p>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-background px-3 py-1.5 text-xs">
              {successLink}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyLink(successLink, "success")}
            >
              <HugeiconsIcon icon={Copy01Icon} className="size-3.5" />
              {copiedId === "success" ? "Da copy!" : "Copy"}
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Chia sẻ link nay cho nguoi duoc moi. Link het han sau 7 ngay.
          </p>
        </div>
      )}

      {/*  Pending invitations */}
      {pendingInvitations.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>Loi moi dang cho</Label>
          {pendingInvitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between rounded-xl border border-border p-3"
            >
              <div>
                <span className="text-sm font-medium text-foreground">
                  {inv.email}
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary">
                    {inv.role === "owner" ? "Chu nhom" : "Nguoi cham soc"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Het han:{" "}
                    {new Date(inv.expires_at).toLocaleDateString("vi-VN")}
                  </span>
                </div>
              </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRevoke(inv.id)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" />
                  Thu hoi
                </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
