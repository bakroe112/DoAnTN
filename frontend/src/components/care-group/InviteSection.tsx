"use client"

import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useEffect, useState } from "react"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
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
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"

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
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [copyStatus, setCopyStatus] = useState<"success" | "error" | null>(null)
  const [revoking, setRevoking] = useState<string | null>(null)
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
    setCopyStatus(null)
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
    if (busy) return
    setBusy(true)
    setRevokeError(null)
    try {
      await revokeInvitation(id)
      setRevoking(null)
      setLink(null)
      onRefresh()
    } catch (reason) {
      setRevokeError(
        errorMessage(reason, "Không thể thu hồi lời mời. Vui lòng thử lại.")
      )
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopyStatus("success")
    } catch {
      setCopyStatus("error")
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
        <FeedbackMessage>{error}</FeedbackMessage>
      </form>
      {link && (
        <div className="space-y-2 rounded-card border bg-accent p-3">
          <p className="text-sm font-medium">Đường dẫn lời mời đã tạo</p>
          <p className="text-xs break-all">{link}</p>
          <div className="flex flex-wrap items-center gap-2">
            <IconButton
              variant="outline"
              onClick={copy}
              icon={copyStatus === "success" ? Tick02Icon : Copy01Icon}
              label="Sao chép liên kết mời"
            />
            <FeedbackMessage variant="success">
              {copyStatus === "success" && "Đã sao chép liên kết mời."}
            </FeedbackMessage>
          </div>
          <FeedbackMessage>
            {copyStatus === "error" &&
              "Không thể sao chép tự động. Bạn có thể chọn và sao chép đường dẫn ở trên."}
          </FeedbackMessage>
          <p className="text-xs text-muted-foreground">
            Chia sẻ đường dẫn với người được mời. Lời mời có hiệu lực trong 7
            ngày.
          </p>
        </div>
      )}
      {loading ? (
        <LoadingState className="min-h-20">Đang tải danh sách lời mời</LoadingState>
      ) : loadError ? (
        <LoadError message={loadError} retry={onRefresh} />
      ) : (
        <InvitationList
          invitations={invitations}
          now={now}
          busy={busy}
          onRevoke={(id) => {
            setRevokeError(null)
            setRevoking(id)
          }}
        />
      )}
      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(value) => {
          if (!value) {
            setRevoking(null)
            setRevokeError(null)
          }
        }}
        title="Thu hồi lời mời"
        description="Bạn có chắc chắn muốn thu hồi lời mời này?"
        confirmLabel="Thu hồi"
        busy={busy}
        error={revokeError}
        onConfirm={() => {
          if (revoking) void revoke(revoking)
        }}
      />
    </div>
  )
}
