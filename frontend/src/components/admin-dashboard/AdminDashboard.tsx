"use client"

import { useState } from "react"
import { RefreshIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { displayTime } from "@/lib/community/constants"
import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import {
  loadAdminDashboard,
  type DashboardPeriod,
} from "@/lib/services/admin-dashboard"
import { Button } from "@/src/components/ui/button"
import { PageHeader } from "@/src/components/ui/page-header"
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "@/src/components/ui/resource-state"
import { CommunityGate } from "../community/CommunityShared"
import { DashboardActivity } from "./DashboardActivity"
import { DashboardAccounts, DashboardQueues } from "./DashboardOverview"

export function AdminDashboard() {
  const account = useCommunity()

  return (
    <CommunityGate account={account}>
      {account.isAdmin && account.user ? (
        <DashboardWorkspace key={account.user.id} />
      ) : (
        <EmptyState description="Chức năng này chỉ dành cho quản trị viên." />
      )}
    </CommunityGate>
  )
}

function DashboardWorkspace() {
  const [period, setPeriod] = useState<DashboardPeriod>(30)
  const resource = useResource(
    String(period),
    loadAdminDashboard,
    "Không thể tải dữ liệu tổng quan. Vui lòng thử lại."
  )
  const error = resource.error ?? resource.refreshError
  const data = error ? null : resource.data
  const overview =
    data ?? (resource.loading ? resource.lastResolved?.data : null)

  return (
    <div className="@container workspace space-y-6 max-md:pt-14">
      <PageHeader
        title="Quản trị hệ thống"
        metadata={
          overview && (
            <span className="text-meta">
              Cập nhật lúc {displayTime(overview.snapshot_at)} · Giờ Việt Nam
            </span>
          )
        }
        actions={
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            disabled={resource.refreshing}
            onClick={resource.refresh}
          >
            <HugeiconsIcon icon={RefreshIcon} aria-hidden="true" />
            Làm mới
          </Button>
        }
      />

      {error ? (
        <LoadError message={error} retry={resource.refresh} />
      ) : overview ? (
        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <DashboardQueues data={overview} />
          <DashboardAccounts accounts={overview.accounts} />
        </div>
      ) : (
        <LoadingState className="min-h-44">
          Đang tải tổng quan quản trị
        </LoadingState>
      )}

      <section
        className="space-y-3"
        aria-labelledby="admin-activity"
        aria-busy={resource.refreshing}
      >
        <PageHeader
          as="h2"
          title={<span id="admin-activity">Hoạt động theo thời gian</span>}
          actions={
            <div
              role="group"
              aria-label="Khoảng thời gian"
              className="flex gap-1 rounded-xl border bg-card p-1"
            >
              {([7, 30] as const).map((days) => (
                <Button
                  key={days}
                  type="button"
                  variant={period === days ? "secondary" : "ghost"}
                  className="min-h-10"
                  aria-pressed={period === days}
                  onClick={() => setPeriod(days)}
                >
                  {days} ngày
                </Button>
              ))}
            </div>
          }
        />
        {data ? (
          <DashboardActivity
            registrations={data.registrations}
            support={data.support_received}
          />
        ) : error ? null : (
          <LoadingState className="min-h-36">
            Đang tải hoạt động trong kỳ
          </LoadingState>
        )}
      </section>
    </div>
  )
}
