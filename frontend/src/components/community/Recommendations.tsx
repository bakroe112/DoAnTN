"use client"

import { useEffect, useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { recommendations } from "@/lib/services/community/entries"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { EntryCard } from "./EntryCard"
import { Pagination } from "./CommunityShared"

export function Recommendations({
  entryId,
  onReady,
}: {
  entryId: string
  onReady: (entryId: string) => void
}) {
  const [page, setPage] = useState(0)
  const resource = useResource(JSON.stringify([entryId, page]), recommendations, "Không thể tải đề xuất")
  useEffect(() => {
    if (!resource.loading) onReady(entryId)
  }, [entryId, onReady, resource.loading])
  return (
    <section className="space-y-4" aria-label="Đề xuất người chăm sóc">
      <h2 className="text-lg font-semibold">Hồ sơ phù hợp với nhu cầu</h2>
      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : resource.data?.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {resource.data.map((e) => (
            <EntryCard key={e.id} entry={e} contact />
          ))}
        </div>
      ) : (
        <EmptyState description="Chưa có hồ sơ đáp ứng đủ tiêu chí. Bạn có thể chỉnh lại lịch, kỹ năng, khu vực hoặc ngân sách của bài nhu cầu." />
      )}
      <Pagination page={page} hasNext={resource.data?.length === 20} onChange={setPage} />
    </section>
  )
}
