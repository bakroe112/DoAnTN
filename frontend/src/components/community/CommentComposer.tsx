"use client"

import { useState } from "react"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { FormField } from "@/src/components/ui/form-field"
import { Textarea } from "@/src/components/ui/textarea"
import { Button } from "@/src/components/ui/button"
import { ActionError } from "./CommunityShared"

export function CommentComposer({
  entryId,
  parentId,
  onSent,
  edit,
}: {
  entryId: string
  parentId?: string
  onSent: () => void
  edit?: { id: string; body: string }
}) {
  const [body, setBody] = useState(edit?.body ?? "")
  const action = useCommunityAction()
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (
          await action.run(() =>
            communityWrite(edit ? "edit_comment" : "comment", {
              id: edit?.id,
              entry_id: entryId,
              parent_id: parentId,
              body,
            })
          )
        ) {
          setBody("")
          onSent()
        }
      }}
    >
      <FormField label={edit ? "Chỉnh sửa bình luận" : parentId ? "Câu trả lời của bạn" : "Viết bình luận"}>
        <Textarea required rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
      </FormField>
      <ActionError error={action.error} />
      <Button type="submit" disabled={action.busy || !body.trim()}>
        {edit ? "Lưu thay đổi" : "Gửi"}
      </Button>
    </form>
  )
}
