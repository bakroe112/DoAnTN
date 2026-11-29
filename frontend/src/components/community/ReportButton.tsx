"use client"

import { useState } from "react"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/src/components/ui/dialog"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { ActionError } from "./CommunityShared"

export function ReportButton({ id, kind }: { id: string; kind: "entry" | "comment" }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [sent, setSent] = useState(false)
  const action = useCommunityAction()
  return (
    <>
      <Button variant="ghost" size="sm" disabled={sent} onClick={() => setOpen(true)}>
        {sent ? "Đã báo cáo" : "Báo cáo"}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!action.busy) setOpen(v)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Báo cáo nội dung</DialogTitle>
            <DialogDescription>Admin sẽ xem nội dung và lý do bạn gửi để xử lý.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              if (await action.run(() => communityWrite("report", { id, kind, reason }))) {
                setSent(true)
                setOpen(false)
              }
            }}
          >
            <FormField label="Lý do báo cáo">
              <Textarea required maxLength={2000} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
            <ActionError error={action.error} />
            <Button disabled={action.busy} type="submit">
              Gửi báo cáo
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
