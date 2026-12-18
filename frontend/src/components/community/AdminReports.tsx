"use client"

import { useState } from "react"
import Link from "next/link"
import { ADMIN_PAGES } from "@/lib/auth/application-access"
import { ButtonLink } from "@/src/components/ui/button-link"
import { listReports } from "@/lib/services/community/admin"
import { communityWrite } from "@/lib/services/community/entries"
import { useResource } from "@/lib/hooks/use-resource"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { Pagination, ActionError } from "./CommunityShared"

export function AdminReports({ reportId }: { reportId?: string }) {
  const [page, setPage] = useState(0)
  const resource = useResource(JSON.stringify({ page, reportId }), listReports, "Không thể tải báo cáo")
  const action = useCommunityAction()
  const [change, setChange] = useState<{ id: string; status: string } | null>(null)
  return (
    <section className="space-y-4">
      {reportId && <ButtonLink href={ADMIN_PAGES.reports} variant="outline">Xem tất cả báo cáo</ButtonLink>}
      <p className="text-sm text-muted-foreground">
        Xem nội dung bị báo cáo và ngữ cảnh trước khi quyết định. Xóa nội dung giữ lại dấu vết xử lý.
      </p>
      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : resource.data?.length ? (
        resource.data.map((r) => (
          <article key={r.id} className="space-y-3 card-background rounded-card border bg-card p-4">
            <h2 className="font-semibold">
              {r.target_kind === "comment" ? "Bình luận bị báo cáo" : "Bài đăng bị báo cáo"}
            </h2>
            <p className="text-sm wrap-anywhere whitespace-pre-wrap">
              <span className="font-medium">Lý do: </span>
              {r.reason}
            </p>
            <blockquote className="border-l-2 pl-3 text-sm wrap-anywhere whitespace-pre-wrap">
              {r.context.title && <p className="font-semibold">{r.context.title}</p>}
              {r.context.body}
            </blockquote>
            <Link
              className="text-sm text-brand-ink underline"
              href={`/admin/content/${r.target_kind === "entry" ? r.target_id : r.context.entry_id}`}
            >
              Xem bài và ngữ cảnh
            </Link>
            <div className="flex flex-wrap gap-2">
              {[
                ["dismissed", "Bỏ qua báo cáo"],
                ["hidden", "Ẩn nội dung"],
                ["deleted", "Xóa nội dung"],
              ].map(([status, label]) => (
                <Button
                  key={status}
                  variant="outline"
                  disabled={action.busy}
                  onClick={() => setChange({ id: r.id, status })}
                >
                  {label}
                </Button>
              ))}
            </div>
          </article>
        ))
      ) : (
        <EmptyState description={reportId ? "Báo cáo này không còn trong hàng chờ xử lý." : "Không có báo cáo chờ xử lý."} />
      )}
      <ActionError error={action.error} />
      {!reportId && <Pagination page={page} hasNext={resource.data?.length === 20} onChange={setPage} />}
      <ConfirmDialog
        open={Boolean(change)}
        onOpenChange={(v) => {
          if (!v) setChange(null)
        }}
        title="Xử lý báo cáo?"
        description="Thao tác được ghi lại trong lịch sử quản trị."
        confirmLabel="Xác nhận"
        busy={action.busy}
        error={action.error}
        onConfirm={() =>
          action.run(async () => {
            if (!change) return
            await communityWrite("resolve_report", change)
            setChange(null)
            resource.refresh()
          })
        }
      />
    </section>
  )
}
