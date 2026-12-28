"use client"

import { useState } from "react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunity, useCommunityRealtime } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listAdminThreads } from "@/lib/services/community/admin-messages"
import { PageHeader } from "@/src/components/ui/page-header"
import { ButtonLink } from "@/src/components/ui/button-link"
import { EmptyState } from "@/src/components/ui/resource-state"
import { AdminContactThread, AdminConversationList } from "@/src/components/messages/AdminContactMessages"
import styles from "@/src/components/messages/conversation-layout.module.css"
import { CommunityGate, Pagination } from "./CommunityShared"

export function AdminMessagesPage({ id }: { id?: string }) {
  const account = useCommunity()
  const [page, setPage] = useState(0)
  const threads = useResource(account.isAdmin ? JSON.stringify([page, null]) : null, listAdminThreads, "Không thể tải hội thoại.")
  const hasNext = threads.data?.length === 20
  useCommunityRealtime("admin_message_threads", account.user ? "admin_id=eq." + account.user.id : undefined, threads.refresh)
  return <CommunityGate account={account}>
    {account.isAdmin && account.user && <div className="workspace @container space-y-4">
      <PageHeader title="Tin nhắn quản trị" actions={
        <ButtonLink variant="outline" href="/admin/accounts">
          <HugeiconsIcon icon={Search01Icon} aria-hidden />
          Tìm tài khoản
        </ButtonLink>
      } />
      <div className={`${styles.layout} ${styles.adminLayout}`}>
        <aside aria-label="Hội thoại quản trị" className="min-w-0 space-y-3">
          <AdminConversationList admin threads={threads} selected={id} />
          {(page > 0 || hasNext) &&
            <Pagination page={page} hasNext={hasNext} onChange={setPage} className="flex-wrap px-1" />}
        </aside>
        {id
          ? <AdminContactThread key={id} id={id} userId={account.user.id} onRead={threads.refresh} />
          : !!threads.data?.length && <EmptyState className="self-start" description="Chọn một hội thoại để xem tin nhắn." />}
      </div>
    </div>}
  </CommunityGate>
}
