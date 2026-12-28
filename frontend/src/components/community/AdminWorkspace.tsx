"use client"

import { useState } from "react"
import type { AdminTab } from "@/lib/auth/application-access"
import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listEntries } from "@/lib/services/community/entries"
import { PageHeader } from "@/src/components/ui/page-header"
import { EmptyState, LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { ButtonLink } from "@/src/components/ui/button-link"
import { EntryCard } from "./EntryCard"
import { EntryReview } from "./EntryReview"
import { CommunityGate, Pagination } from "./CommunityShared"
import { AdminAccounts } from "./AdminAccounts"
import { AdminReports } from "./AdminReports"
import { AdminCareFeedback } from "./AdminCareFeedback"
import { AdminSupportRequests } from "./AdminSupportRequests"
import { ModerationFilters, INITIAL_MODERATION_FILTER, type ModerationFilter } from "./ModerationFilters"

const tabs = {
  content: "Duyệt nội dung",
  accounts: "Tài khoản",
  reports: "Báo cáo vi phạm",
  support: "Yêu cầu hỗ trợ",
}
export function AdminWorkspace({
  tab,
  initialReviewStatus = "all",
  reportId,
  feedback = false,
}: {
  tab: AdminTab
  initialReviewStatus?: "all" | "pending"
  reportId?: string
  feedback?: boolean
}) {
  const account = useCommunity()
  const [filters, setFilters] = useState<ModerationFilter>({ ...INITIAL_MODERATION_FILTER, reviewStatus: initialReviewStatus })
  const [page, setPage] = useState(0)
  const resource = useResource(
    account.isAdmin && tab === "content" ? JSON.stringify({ ...filters, moderation: true, page }) : null,
    listEntries,
    "Không thể tải nội dung kiểm duyệt"
  )
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-6xl space-y-5">
        <PageHeader
          title={tabs[tab]}
          actions={
            account.isAdmin && tab === "content" ? (
              <ButtonLink href="/admin/new">Viết bài chia sẻ</ButtonLink>
            ) : undefined
          }
        />
        {!account.identity?.is_admin ? (
          <EmptyState description="Chức năng này chỉ dành cho quản trị viên." />
        ) : (
          <>
            <section aria-label={tabs[tab]}>
              {tab === "accounts" ? (
                <AdminAccounts />
              ) : tab === "reports" ? (
                <div className="space-y-4">
                  <nav aria-label="Loại báo cáo" className="flex flex-wrap gap-2">
                    <ButtonLink href="/admin/reports" variant={feedback ? "outline" : "default"}>Bài đăng và bình luận</ButtonLink>
                    <ButtonLink href="/admin/reports?feedback=1" variant={feedback ? "default" : "outline"}>Tài khoản và đánh giá</ButtonLink>
                  </nav>
                  {feedback ? <AdminCareFeedback key={reportId ?? "all-feedback"} focus={reportId} />
                    : <AdminReports key={reportId ?? "all"} reportId={reportId} />}
                </div>
              ) : tab === "support" ? (
                <AdminSupportRequests />
              ) : (
                <div className="space-y-4">
                  <ModerationFilters
                    value={filters}
                    onChange={(next) => {
                      setFilters(next)
                      setPage(0)
                    }}
                  />
                  {resource.loading ? (
                    <LoadingState />
                  ) : resource.error ? (
                    <LoadError message={resource.error} retry={resource.refresh} />
                  ) : resource.data?.length ? (
                    resource.data.map((e) => (
                      <article key={e.id} aria-label={`Nội dung: ${e.title}`} className="space-y-2">
                        <EntryCard entry={e} moderation />
                        <EntryReview entry={e} onChange={resource.refresh} />
                      </article>
                    ))
                  ) : (
                    <EmptyState description="Không có nội dung phù hợp với bộ lọc." />
                  )}
                  <Pagination page={page} hasNext={resource.data?.length === 20} onChange={setPage} />
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </CommunityGate>
  )
}
