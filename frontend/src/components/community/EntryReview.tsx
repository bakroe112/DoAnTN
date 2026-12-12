"use client"

import { useState } from "react"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import { Textarea } from "@/src/components/ui/textarea"
import { FormField } from "@/src/components/ui/form-field"
import { ActionError } from "./CommunityShared"
import type { CommunityEntry, ReviewStatus } from "@/lib/types/community"
import { ButtonLink } from "@/src/components/ui/button-link"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/src/components/ui/dialog"

export function EntryReview({ entry, onChange }: { entry: CommunityEntry; onChange: () => void }) {
  const [note, setNote] = useState("")
  const [next, setNext] = useState<ReviewStatus | null>(null)
  const action = useCommunityAction()
  function review(status: ReviewStatus) {
    return action.run(async () => {
      await communityWrite("review", { id: entry.id, status, note: status === "published" ? "" : note, expected_status: entry.status })
      setNext(null)
      setNote("")
      onChange()
    })
  }
  const pendingLabel = entry.status === "published" ? "Thu hồi duyệt" : "Đưa về chờ duyệt"
  const actionLabel = next === "hidden" ? "Ẩn nội dung" : next === "pending" ? pendingLabel : "Yêu cầu sửa"
  const canHide = ["published", "pending", "rejected"].includes(entry.status)
  return (
    <section className="space-y-2 card-background rounded-card border bg-card p-3" aria-label="Thao tác kiểm duyệt">
      <div className="flex flex-wrap gap-2">
        <ButtonLink variant="outline" href={`/admin/content/${entry.id}/edit`}>
          Chỉnh sửa nội dung
        </ButtonLink>
        {entry.status === "pending" && (
          <>
            <Button disabled={action.busy} onClick={() => review("published")}>
              Duyệt xuất bản
            </Button>
            <Button
              variant="outline"
              disabled={action.busy}
              onClick={() => {
                setNext("rejected")
                setNote("")
              }}
            >
              Yêu cầu sửa
            </Button>
          </>
        )}
        {["published", "hidden", "rejected"].includes(entry.status) && (
          <Button
            variant="outline"
            disabled={action.busy}
            onClick={() => {
              setNext("pending")
              setNote("")
            }}
          >
            {pendingLabel}
          </Button>
        )}
        {canHide && (
          <Button
            variant="outline"
            disabled={action.busy}
            onClick={() => {
              setNext("hidden")
              setNote("")
            }}
          >
            Ẩn nội dung
          </Button>
        )}
      </div>
      <ActionError error={action.error} />
      <Dialog
        open={next !== null}
        onOpenChange={(open) => {
          if (!open && !action.busy) setNext(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionLabel}</DialogTitle>
            <DialogDescription>
              {next === "hidden"
                ? "Nội dung sẽ được gỡ khỏi bảng tin và tìm kiếm, đồng thời lưu trạng thái đã ẩn."
                : next === "pending"
                  ? "Nội dung sẽ không xuất hiện công khai cho đến khi được duyệt lại."
                  : "Tác giả sẽ thấy lý do để chỉnh sửa và gửi duyệt lại."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              if (next) void review(next)
            }}
          >
            <p className="font-medium wrap-anywhere">{entry.title}</p>
            <FormField label="Lý do kiểm duyệt">
              <Textarea required maxLength={2000} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
            </FormField>
            <ActionError error={action.error} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={action.busy || !note.trim()}>
                Xác nhận
              </Button>
              <Button type="button" variant="outline" disabled={action.busy} onClick={() => setNext(null)}>
                Hủy
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
