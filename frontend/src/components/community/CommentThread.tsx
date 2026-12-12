"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { useCommunityRealtime } from "@/lib/hooks/use-community"
import { listComments } from "@/lib/services/community/comments"
import { LoadingState, LoadError, EmptyState } from "@/src/components/ui/resource-state"
import { Button } from "@/src/components/ui/button"
import { CommentItem } from "./CommentItem"
import { CommentComposer } from "./CommentComposer"
import { Pagination } from "./CommunityShared"

function Replies({
  entryId,
  parentId,
  userId,
  revision,
  onChange,
  readOnly,
}: {
  entryId: string
  parentId: string
  userId: string
  revision: number
  onChange: () => void
  readOnly: boolean
}) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const resource = useResource(
    JSON.stringify({ entry: entryId, parent: parentId, page }),
    listComments,
    "Không thể tải câu trả lời"
  )
  const refreshReplies = resource.refresh
  useEffect(() => {
    if (revision) refreshReplies()
  }, [revision, refreshReplies])
  return (
    <div className="border-l-2 border-brand-soft pl-3 sm:pl-5">
      <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>
        {open ? "Thu gọn" : "Xem"} {resource.data?.count ?? 0} câu trả lời
      </Button>
      {open && (
        <>
          {resource.loading ? (
            <LoadingState />
          ) : resource.error ? (
            <LoadError message={resource.error} retry={resource.refresh} />
          ) : (
            resource.data?.items.map((c) => (
              <CommentItem key={c.id} comment={c} userId={userId} onChange={onChange} readOnly={readOnly} />
            ))
          )}
          <Pagination page={page} hasNext={(resource.data?.count ?? 0) > (page + 1) * 20} onChange={setPage} />
        </>
      )}
    </div>
  )
}
export function CommentThread({
  entryId,
  userId,
  readOnly = false,
  canFollowAnchor = true,
}: {
  entryId: string
  userId: string
  readOnly?: boolean
  canFollowAnchor?: boolean
}) {
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)
  const resource = useResource(JSON.stringify({ entry: entryId, page }), listComments, "Không thể tải bình luận")
  const sectionRef = useRef<HTMLElement>(null)
  const followedAnchor = useRef<string | null>(null)
  useEffect(() => {
    const section = sectionRef.current
    if (
      !canFollowAnchor ||
      resource.loading ||
      !section ||
      window.location.hash !== "#binh-luan" ||
      followedAnchor.current === entryId
    ) return
    followedAnchor.current = entryId
    section.focus({ preventScroll: true })
    section.scrollIntoView({ behavior: "instant" })
  }, [canFollowAnchor, entryId, resource.loading])
  const refreshComments = resource.refresh
  const refresh = useCallback(() => {
    refreshComments()
    setRevision((v) => v + 1)
  }, [refreshComments])
  useCommunityRealtime("community_comments", `entry_id=eq.${entryId}`, refresh)
  return (
    <section
      ref={sectionRef}
      id="binh-luan"
      tabIndex={-1}
      aria-label="Bình luận"
      className="scroll-mt-20 space-y-4 card-background rounded-card border bg-card p-4 sm:p-6"
    >
      <h2 className="text-lg font-semibold">Bình luận ({resource.data?.total ?? 0})</h2>
      {!readOnly && (
        <CommentComposer
          entryId={entryId}
          onSent={() => {
            setPage(0)
            refresh()
          }}
        />
      )}
      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : resource.data?.items.length ? (
        resource.data.items.map((c) => (
          <div key={c.id}>
            <CommentItem comment={c} userId={userId} onChange={refresh} readOnly={readOnly} />
            <Replies
              entryId={entryId}
              parentId={c.id}
              userId={userId}
              revision={revision}
              onChange={refresh}
              readOnly={readOnly}
            />
          </div>
        ))
      ) : (
        <EmptyState description="Chưa có bình luận. Hãy bắt đầu cuộc trao đổi." />
      )}
      <Pagination page={page} hasNext={(resource.data?.count ?? 0) > (page + 1) * 20} onChange={setPage} />
    </section>
  )
}
