"use client"

import { useState } from "react"
import { CheckmarkCircle02Icon, Flag02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { reportCareFeedback } from "@/lib/services/community/care-feedback"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { IconButton } from "@/src/components/ui/icon-button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { ActionError } from "./CommunityShared"

export function CareFeedbackReport({ target, kind, onSent }: {
  target: string
  kind: "account" | "review"
  onSent?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [sent, setSent] = useState(false)
  const action = useCommunityAction()
  const label = kind === "account" ? "Báo cáo tài khoản" : "Báo cáo đánh giá"
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!action.busy && !sent) setOpen(value) }}>
      <DialogTrigger render={
        <IconButton
          icon={sent ? CheckmarkCircle02Icon : Flag02Icon}
          label={sent ? "Đã gửi báo cáo" : label}
          size="icon-lg"
          variant="ghost"
          aria-disabled={sent || undefined}
          className={sent ? "rounded-full text-success-ink" : "rounded-full text-muted-foreground"}
        />
      } />
      <span role="status" className="sr-only">{sent ? "Đã gửi báo cáo cho quản trị viên." : ""}</span>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>Quản trị viên sẽ xem lý do và ngữ cảnh trước khi xử lý.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault()
          void action.run(async () => {
            await reportCareFeedback(kind, target, reason)
            setSent(true)
            setOpen(false)
            onSent?.()
          })
        }}>
          <FormField label="Lý do">
            <Textarea value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={2000} rows={4} />
          </FormField>
          <ActionError error={action.error} />
          <LoadingButton disabled={!reason.trim()} type="submit" pendingLabel={action.busy ? "Đang gửi báo cáo" : undefined}>
            <HugeiconsIcon icon={Flag02Icon} aria-hidden />
            Gửi báo cáo
          </LoadingButton>
        </form>
      </DialogContent>
    </Dialog>
  )
}
