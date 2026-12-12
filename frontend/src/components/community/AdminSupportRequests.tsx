"use client"

import { useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import {
  listSupportRequests,
  SUPPORT_REQUESTS_PAGE_SIZE,
} from "@/lib/services/account-support"
import { dateUtils } from "@/lib/utils/date-utils"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "@/src/components/ui/resource-state"
import { AccountInfoDialog } from "./AccountInfoDialog"
import { Pagination } from "./CommunityShared"

export function AdminSupportRequests() {
  const [page, setPage] = useState(0)
  const [senderId, setSenderId] = useState<string | null>(null)
  const resource = useResource(
    String(page),
    listSupportRequests,
    "Không thể tải yêu cầu hỗ trợ."
  )

  if (resource.loading) return <LoadingState />
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />

  const requests = resource.data ?? []
  return (
    <div className="space-y-4">
      {requests.length ? (
        <ul className="space-y-3">
          {requests.slice(0, SUPPORT_REQUESTS_PAGE_SIZE).map((request) => (
            <li key={`${request.sender_id}:${request.id}`}>
              <Card className="space-y-3 p-4 sm:p-5">
                <div className="space-y-1">
                  <h2 className="font-semibold wrap-anywhere">
                    {request.subject}
                  </h2>
                  <time
                    dateTime={request.created_at}
                    className="text-sm text-muted-foreground tabular-nums"
                  >
                    {dateUtils.formatDateTime(request.created_at)}
                  </time>
                </div>
                <p className="text-sm wrap-anywhere whitespace-pre-wrap">
                  {request.message}
                </p>
                <Button
                  variant="outline"
                  onClick={() => setSenderId(request.sender_id)}
                >
                  Xem người gửi
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState description="Chưa có yêu cầu hỗ trợ." />
      )}
      <Pagination
        page={page}
        hasNext={requests.length > SUPPORT_REQUESTS_PAGE_SIZE}
        onChange={setPage}
      />
      <AccountInfoDialog
        accountId={senderId}
        onClose={() => setSenderId(null)}
      />
    </div>
  )
}
