"use client"

import { useId, useState } from "react"
import { Cancel01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { useResource } from "@/lib/hooks/use-resource"
import { displayTime } from "@/lib/community/constants"
import { loadReviews } from "@/lib/services/community/care-feedback"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { CareFeedbackReport } from "./CareFeedbackReport"
import { CareRatingBadge } from "./CareRatingBadge"
import { CareReviewForm, EvidenceFiles } from "./CareReviewForm"
import { Pagination } from "./CommunityShared"

export function CareReviews({ peer, viewer }: { peer: string; viewer: string }) {
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(false)
  const formId = useId()
  const resource = useResource(JSON.stringify([peer, page]), loadReviews, "Không thể tải đánh giá.")
  if (resource.loading) return <LoadingState />
  if (resource.error) return <LoadError message={resource.error} retry={resource.refresh} />
  const data = resource.data
  if (!data) return null
  return (
    <section aria-label="Đánh giá người chăm sóc" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold">Đánh giá người chăm sóc</h3>
          <CareRatingBadge summary={data.summary} />
        </div>
        {data.canRate && (!data.own || data.own.editable) && (
          <IconButton
            icon={editing ? Cancel01Icon : PencilEdit02Icon}
            label={editing ? "Đóng biểu mẫu" : data.own ? "Sửa đánh giá của bạn" : "Viết đánh giá"}
            size="icon-lg"
            variant="ghost"
            className="rounded-full text-muted-foreground"
            aria-expanded={editing}
            aria-controls={formId}
            onClick={() => setEditing((value) => !value)}
          />
        )}
      </div>
      <div id={formId} hidden={!editing || !data.canRate || Boolean(data.own && !data.own.editable)}>
        {editing && data.canRate && (!data.own || data.own.editable) && (
          <CareReviewForm peer={peer} viewer={viewer} initial={data.own} onSaved={() => {
            setEditing(false)
            setPage(0)
            resource.refresh()
          }} />
        )}
      </div>
      {data.own && !data.own.editable && (
        <p className="text-sm text-muted-foreground">Đánh giá của bạn đang được kiểm duyệt hoặc đã bị gỡ.</p>
      )}
      {data.own?.evidence.length ? <EvidenceFiles paths={data.own.evidence} /> : null}
      <ul className="divide-y">
        {data.reviews.map((review) => (
          <li key={review.id} className="space-y-2 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{review.stars}/5 sao <span className="font-normal text-muted-foreground">· {displayTime(review.updated_at)}</span></p>
              {peer === viewer && !review.pending && (
                <CareFeedbackReport kind="review" target={review.id} onSent={resource.refresh} />
              )}
            </div>
            {review.body && <p className="whitespace-pre-wrap wrap-anywhere text-sm">{review.body}</p>}
            {peer === viewer && review.pending && <p className="text-sm text-muted-foreground">Báo cáo đang chờ xử lý</p>}
          </li>
        ))}
      </ul>
      {(page > 0 || data.reviews.length === 20) &&
        <Pagination page={page} hasNext={data.reviews.length === 20} onChange={setPage} />}
      {resource.refreshError && <LoadError message={resource.refreshError} retry={resource.refresh} />}
    </section>
  )
}
