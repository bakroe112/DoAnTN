"use client"

import { useEffect, useState } from "react"
import type { CareGroupInvitation } from "@/lib/types/care-group"
import {
  createInvitation,
  revokeInvitation,
  buildInvitationLink,
} from "@/lib/services/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { InvitationList } from "./InvitationList"
import { LoadError } from "./GroupState"
import { Skeleton } from "@/src/components/ui/skeleton"

export function InviteSection({
  groupId,
  invitations,
  onRefresh,
  loading,
  loadError,
}: {
  groupId: string
  invitations: CareGroupInvitation[]
  onRefresh: () => void
  loading?: boolean
  loadError?: string | null
}) {
  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  async function invite(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    setLink(null)
    setCopied(false)
    try {
      const token = await createInvitation(groupId, email)
      setLink(buildInvitationLink(token))
      setEmail("")
      onRefresh()
    } catch (reason) {
      setError(errorMessage(reason, "Không thể tạo lời mời"))
    } finally {
      setBusy(false)
    }
  }

  async function revoke(id: string) {
    if (busy || !confirm("Thu hồi lời mời này?")) return
    setBusy(true)
    setError(null)
    try {
      await revokeInvitation(id)
      setLink(null)
      onRefresh()
    } catch (reason) {
      setError(errorMessage(reason, "Không thể thu hồi lời mời"))
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setError(
        "Không thể sao chép tự động. Bạn có thể chọn và sao chép đường dẫn bên dưới."
      )
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={invite} className="space-y-2">
        <Label htmlFor="invite-email">Email thành viên mới</Label>
        <div className="flex gap-2">
          <Input
            id="invite-email"
            type="email"
            required
            disabled={busy}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="email@example.com"
          />
          <Button type="submit" disabled={busy || !email.trim()}>
            {busy ? "Đang xử lý..." : "Mời"}
          </Button>
        </div>
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {link && (
        <div className="space-y-2 rounded-xl border bg-accent p-3">
          <p className="text-sm font-medium">Đường dẫn lời mời đã tạo</p>
          <p className="text-xs break-all">
            {link}
          </p>
          <Button variant="outline" size="sm" onClick={copy}>
            {copied ? "Đã sao chép" : "Sao chép"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Chia sẻ đường dẫn với người được mời. Lời mời có hiệu lực trong 7
            ngày.
          </p>
        </div>
      )}
      {loading ? (
        <Skeleton className="h-20" />
      ) : loadError ? (
        <LoadError message={loadError} retry={onRefresh} />
      ) : (
        <InvitationList
          invitations={invitations}
          now={now}
          busy={busy}
          onRevoke={revoke}
        />
      )}
    </div>
  )
}
