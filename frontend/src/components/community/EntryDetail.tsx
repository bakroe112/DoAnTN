"use client"

import { useState } from "react"
import { ADMIN_PAGES } from "@/lib/auth/application-access"
import { useCommunity, useCommunityAction } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { getEntry, listEntries, communityWrite } from "@/lib/services/community/entries"
import { displayTime, ENTRY_LABELS, STATUS_LABELS } from "@/lib/community/constants"
import { PageHeader } from "@/src/components/ui/page-header"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { Button } from "@/src/components/ui/button"
import { ButtonLink } from "@/src/components/ui/button-link"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { EntryForm } from "./EntryForm"
import { EntryCard } from "./EntryCard"
import { CommunityGate, ActionError } from "./CommunityShared"
import { CommentThread } from "./CommentThread"
import { ContactButton } from "./ContactButton"
import { ReportButton } from "./ReportButton"
import { EntryReview } from "./EntryReview"
import { Recommendations } from "./Recommendations"
import { CriteriaSummary } from "./CriteriaSummary"
import { EntryImage } from "./EntryImage"
import { CareReviews } from "./CareReviews"

export function EntryDetail({ id, editing = false }: { id: string; editing?: boolean }) {
  const account = useCommunity()
  const resource = useResource(
    account.identity?.active ? id : null,
    getEntry,
    "Không tìm thấy bài hoặc bạn không có quyền xem"
  )
  const entry = resource.data
  const action = useCommunityAction()
  const [archive, setArchive] = useState(false)
  const [recommendationsReadyFor, setRecommendationsReadyFor] = useState<string | null>(null)
  const own = entry?.author_id === account.user?.id
  const canEdit = account.isAdmin || own
  const linked = useResource(
    entry?.kind === "introduction" ? JSON.stringify({ kind: "profile", mine: true, author: entry.author_id }) : null,
    listEntries,
    "Không thể tải hồ sơ liên quan"
  )
  const linkedProfile = linked.data?.find((e) => e.status === "published")
  const showRecommendations =
    !account.isAdmin && own && entry?.kind === "request" && entry.status === "published" && entry.is_open
  const contact =
    entry?.is_open &&
    !account.isAdmin &&
    !own &&
    entry?.status === "published" &&
    ((account.profile?.account_role === "owner" && ["profile", "introduction"].includes(entry.kind)) ||
      (account.profile?.account_role === "caregiver" && entry.kind === "request"))
  if (editing && entry && canEdit) return <EntryForm initial={entry} profile={entry.kind === "profile"} />
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-5xl space-y-5">
        <ButtonLink variant="outline" href={account.isAdmin ? ADMIN_PAGES.content : "/community"}>
          {account.isAdmin ? "Về quản trị nội dung" : "Về bảng tin"}
        </ButtonLink>
        {resource.loading ? (
          <LoadingState />
        ) : resource.error ? (
          <LoadError message={resource.error} retry={resource.refresh} />
        ) : (
          entry && (
            <>
              <article className="space-y-5 card-background rounded-card border bg-card p-4 sm:p-6">
                <p className="text-sm text-brand-ink">
                  {ENTRY_LABELS[entry.kind]} · {STATUS_LABELS[entry.status]}
                  {!entry.is_open ? " · Đã đóng / ngừng nhận việc" : ""}
                </p>
                <PageHeader
                  title={entry.title}
                  metadata={`${entry.author_name} · ${displayTime(entry.created_at)}`}
                />
                <p className="leading-relaxed wrap-anywhere whitespace-pre-wrap">{entry.body}</p>
                {entry.image_path && <EntryImage path={entry.image_path} alt={`Ảnh đính kèm: ${entry.title}`} />}
                {entry.kind !== "knowledge" && <CriteriaSummary value={entry.criteria} />}
                {entry.review_note && (
                  <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning-ink">
                    Phản hồi kiểm duyệt: {entry.review_note}
                  </p>
                )}
                <div className="flex flex-wrap items-start gap-2">
                  {contact && <ContactButton entryId={entry.id} />}
                  {own && !account.isAdmin && (
                    <>
                      <ButtonLink
                        variant="outline"
                        href={`${account.isAdmin ? "/admin/content" : "/community"}/${entry.id}/edit`}
                      >
                        Chỉnh sửa
                      </ButtonLink>
                      {entry.kind !== "knowledge" && (
                        <Button
                          variant="outline"
                          disabled={action.busy}
                          onClick={() =>
                            action.run(async () => {
                              await communityWrite("entry_state", { id, state: entry.is_open ? "close" : "open" })
                              resource.refresh()
                            })
                          }
                        >
                          {entry.is_open ? "Đóng / ngừng nhận việc" : "Mở nhận liên hệ"}
                        </Button>
                      )}
                      <Button variant="outline" onClick={() => setArchive(true)}>
                        Lưu trữ bài
                      </Button>
                    </>
                  )}
                  {!account.isAdmin && !own && entry.status === "published" && (
                    <ReportButton id={entry.id} kind="entry" />
                  )}
                </div>
                <ActionError error={action.error} />
              </article>
              {!account.isAdmin && account.user && entry.kind === "profile" &&
                (account.role === "owner" || own) && (
                  <div className="rounded-card border bg-card p-4">
                    <CareReviews key={entry.author_id} peer={entry.author_id} viewer={account.user.id} />
                  </div>
                )}
              {linkedProfile && (
                <section className="space-y-2">
                  <h2 className="font-semibold">Hồ sơ nghề nghiệp của tác giả</h2>
                  <EntryCard
                    entry={linkedProfile}
                    moderation={account.isAdmin}
                    contact={!account.isAdmin && account.role === "owner"}
                  />
                </section>
              )}
              {account.identity?.is_admin && <EntryReview entry={entry} onChange={resource.refresh} />}
              {showRecommendations && (
                <Recommendations entryId={entry.id} onReady={setRecommendationsReadyFor} />
              )}
              {entry.status === "published" && account.user && entry.kind !== "profile" && (
                <CommentThread
                  entryId={entry.id}
                  userId={account.user.id}
                  readOnly={account.isAdmin}
                  canFollowAnchor={!linked.loading && (!showRecommendations || recommendationsReadyFor === entry.id)}
                />
              )}
            </>
          )
        )}
        <ConfirmDialog
          open={archive}
          onOpenChange={setArchive}
          title="Lưu trữ bài đăng?"
          description="Bài sẽ không còn hiển thị trong bảng tin và tìm kiếm."
          confirmLabel="Lưu trữ"
          busy={action.busy}
          error={action.error}
          onConfirm={() =>
            action.run(async () => {
              await communityWrite("entry_state", { id, state: "archive" })
              setArchive(false)
              resource.refresh()
            })
          }
        />
      </div>
    </CommunityGate>
  )
}
