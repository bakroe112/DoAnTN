"use client"

import type { ReactNode } from "react"
import { reportDate } from "@/lib/dashboard/dates"
import { useDashboardClock } from "@/lib/hooks/use-dashboard-clock"
import { useDashboardRange } from "@/lib/hooks/use-dashboard-range"
import { useDashboardReports } from "@/lib/hooks/use-dashboard-reports"
import type { ReportResource } from "@/lib/types/dashboard"
import { DashboardFilters } from "./DashboardFilters"
import { DashboardOverview } from "./DashboardOverview"
import { EldersReport } from "./EldersReport"
import { MedicationReport } from "./MedicationReport"
import { PaymentsReport } from "./PaymentsReport"
import { TasksReport } from "./TasksReport"

export function DashboardWorkspace({
  userId,
  groupId,
  groupSelector,
}: {
  userId: string
  groupId: string | null
  groupSelector: ReactNode
}) {
  const now = useDashboardClock()
  const today = reportDate(now)
  const filter = useDashboardRange(today)
  const scope = `${userId}:${groupId}:${filter.range.from}:${filter.range.until}`
  const reports = useDashboardReports(userId, groupId, filter.range, now)
  function groupResource<T>(resource: ReportResource<T>): ReportResource<T> {
    if (!groupId)
      return {
        ...resource,
        data: null,
        loading: false,
        error: null,
        refreshError: null,
      }
    const error = reports.membership.error || reports.membership.refreshError
    if (reports.membership.loading || error)
      return {
        ...resource,
        data: null,
        loading: reports.membership.loading,
        error,
        refreshError: null,
        refresh: reports.membership.refresh,
      }
    return resource
  }
  const scoped = {
    ...reports,
    elders: groupResource(reports.elders),
    medication: groupResource(reports.medication),
    payments: groupResource(reports.payments),
  }
  const refreshing = [
    reports.membership,
    scoped.elders,
    scoped.medication,
    scoped.payments,
    reports.tasks,
    reports.overdue,
  ].some((value) => value.refreshing)
  return (
    <div className="min-w-0 space-y-8">
      <DashboardFilters
        groupSelector={groupSelector}
        filter={filter}
        today={today}
        refreshing={refreshing}
        refresh={reports.refresh}
      />
      <DashboardOverview reports={scoped} isOwner={reports.isOwner} />
      <EldersReport key={`elders:${scope}`} resource={scoped.elders} />
      <MedicationReport
        key={`medication:${scope}`}
        resource={scoped.medication}
        range={filter.range}
      />
      <PaymentsReport
        key={`payments:${scope}`}
        resource={scoped.payments}
        range={filter.range}
        isOwner={reports.isOwner}
      />
      <TasksReport
        key={`tasks:${scope}`}
        resource={reports.tasks}
        overdue={reports.overdue}
        range={filter.range}
      />
    </div>
  )
}
