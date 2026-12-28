"use client"

import { useState } from "react"
import type { CommunityComment } from "@/lib/types/community"
import { displayTime } from "@/lib/community/constants"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { CommentComposer } from "./CommentComposer"
import { ReportButton } from "./ReportButton"
import { ProfileAvatar } from "../account/ProfileAvatar"
import { PublicAuthorProfile } from "./PublicAuthorProfile"

export function CommentItem({
  comment,
  userId,
  onChange,
  readOnly = false,
}: {
  comment: CommunityComment
  userId: string
  onChange: () => void
  readOnly?: boolean
}) {
  const [reply, setReply] = useState(false)
  const [edit, setEdit] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const action = useCommunityAction()
  const own = comment.author_id === userId
  const visible = comment.status === "visible"
  return (
    <article className="min-w-0 space-y-2 border-b py-4 last:border-0">
      <div className="flex items-center gap-2">
        {visible && !readOnly ? (
          <PublicAuthorProfile kind="comment" id={comment.id} name={comment.author_name}
            avatar={comment.avatar_url} avatarClassName="size-8">
            <span className="text-sm text-muted-foreground"> · {displayTime(comment.created_at)}{comment.edited_at && " · đã chỉnh sửa"}</span>
          </PublicAuthorProfile>
        ) : <>
        <ProfileAvatar name={comment.author_name} src={comment.avatar_url} className="size-8" />
        <p className="text-sm">
          <span className="font-semibold">{comment.author_name}</span>
          <span className="text-muted-foreground">
            {" "}
            · {displayTime(comment.created_at)}
            {comment.edited_at && visible ? " · đã chỉnh sửa" : ""}
          </span>
        </p>
        </>}
      </div>
      {edit && visible ? (
        <CommentComposer
          entryId={comment.entry_id}
          edit={comment}
          onSent={() => {
            setEdit(false)
            onChange()
          }}
        />
      ) : (
        <p className={`text-sm wrap-anywhere whitespace-pre-wrap ${visible ? "" : "text-muted-foreground"}`}>
          {visible ? (
            <>
              {comment.reply_to_name && <span className="text-brand-ink">@{comment.reply_to_name} </span>}
              {comment.body}
            </>
          ) : comment.status === "hidden" ? (
            "Bình luận đã được admin ẩn."
          ) : (
            "Bình luận đã được xóa."
          )}
        </p>
      )}
      {!readOnly && (
        <div className="flex flex-wrap gap-1">
          <Button variant="ghost" size="sm" onClick={() => setReply(!reply)}>
            {reply ? "Đóng trả lời" : "Trả lời"}
          </Button>
          {own && visible && (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEdit(!edit)}>
                {edit ? "Hủy sửa" : "Sửa"}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(true)}>
                Xóa
              </Button>
            </>
          )}
          {visible && !own && <ReportButton id={comment.id} kind="comment" />}
        </div>
      )}
      {!readOnly && reply && (
        <CommentComposer
          entryId={comment.entry_id}
          parentId={comment.id}
          onSent={() => {
            setReply(false)
            onChange()
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Xóa bình luận?"
        description="Các câu trả lời vẫn được giữ lại."
        confirmLabel="Xóa bình luận"
        busy={action.busy}
        error={action.error}
        onConfirm={() =>
          action.run(async () => {
            await communityWrite("delete_comment", { id: comment.id })
            setDeleting(false)
            onChange()
          })
        }
      />
    </article>
  )
}
