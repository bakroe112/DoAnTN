"use client"

import Link from "next/link"
import { useCommunity, useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listConversations } from "@/lib/services/community/direct"
import { displayTime } from "@/lib/community/constants"
import { PageHeader } from "@/src/components/ui/page-header"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { CommunityGate } from "./CommunityShared"
import { MessageNavigation } from "./MessageNavigation"

export function DirectInbox() {
  const account = useCommunity()
  const resource = useResource(
    account.identity?.active ? (account.user?.id ?? null) : null,
    listConversations,
    "Không thể tải cuộc trò chuyện"
  )
  useCommunityRealtime("direct_conversations", undefined, resource.refresh)
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-4xl space-y-5">
        <PageHeader title="Chat riêng" description="Trao đổi nhu cầu trước khi tham gia nhóm chăm sóc." />
        <MessageNavigation direct />
        {resource.loading ? (
          <LoadingState />
        ) : resource.error ? (
          <LoadError message={resource.error} retry={resource.refresh} />
        ) : resource.data?.length ? (
          <ul className="divide-y rounded-xl border bg-card">
            {resource.data.map((c) => (
              <li key={c.id}>
                <Link
                  className="flex min-h-20 items-center justify-between gap-3 rounded-xl p-4 hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-ring"
                  href={`/messages/direct/${c.id}`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">
                      {c.owner_id === account.user?.id ? c.caregiver_name : c.owner_name}
                    </p>
                    <p className="text-sm text-muted-foreground">{displayTime(c.updated_at)}</p>
                  </div>
                  {c.unread_count > 0 && (
                    <span className="rounded-full bg-brand-soft px-3 py-1 text-sm text-brand-ink">
                      {c.unread_count} chưa đọc
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState description="Chưa có cuộc trò chuyện. Mở bài nhu cầu hoặc hồ sơ người chăm sóc rồi chọn Nhắn tin trao đổi." />
        )}
      </div>
    </CommunityGate>
  )
}
