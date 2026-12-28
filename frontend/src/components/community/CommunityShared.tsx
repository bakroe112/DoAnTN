"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { Button } from "@/src/components/ui/button"
import { PageLoading, LoadError, EmptyState } from "@/src/components/ui/resource-state"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { useCommunity } from "@/lib/hooks/use-community"
import { cn } from "@/lib/utils"

export function CommunityGate({
  account,
  children,
}: {
  account: ReturnType<typeof useCommunity>
  children: ReactNode
}) {
  if (account.loading) return <PageLoading />
  if (account.error)
    return (
      <LoadError
        message={account.error}
        retry={() => {
          account.refresh()
          account.refreshIdentity()
        }}
      />
    )
  if (!account.user)
    return (
      <EmptyState description="Vui lòng đăng nhập để tiếp tục." action={<Link href="/auth/signin">Đăng nhập</Link>} />
    )
  if (!account.identity?.active)
    return <EmptyState description="Tài khoản không hoạt động. Vui lòng liên hệ quản trị viên." />
  return <>{children}</>
}
export function Pagination({
  page,
  hasNext,
  onChange,
  className,
}: {
  page: number
  hasNext: boolean
  onChange: (page: number) => void
  className?: string
}) {
  return (
    <nav aria-label="Phân trang" className={cn("flex items-center justify-between gap-3", className)}>
      <Button variant="outline" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Trang trước
      </Button>
      <span className="text-sm text-muted-foreground">Trang {page + 1}</span>
      <Button variant="outline" disabled={!hasNext} onClick={() => onChange(page + 1)}>
        Trang sau
      </Button>
    </nav>
  )
}
export function ActionError({ error }: { error: string | null }) {
  return error ? <FeedbackMessage role="alert">{error}</FeedbackMessage> : null
}
