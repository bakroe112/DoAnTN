"use client"

import { useState, type ReactNode } from "react"
import {
  Invoice01Icon,
  Medicine02Icon,
  TaskDaily01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons"
import { reportDate } from "@/lib/dashboard/dates"
import { useDashboardClock } from "@/lib/hooks/use-dashboard-clock"
import { useDashboardRange } from "@/lib/hooks/use-dashboard-range"
import { useDashboardReports } from "@/lib/hooks/use-dashboard-reports"
import type { ReportResource } from "@/lib/types/dashboard"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import { DashboardFilters } from "./DashboardFilters"
import { DashboardOverview } from "./DashboardOverview"
import { EldersReport } from "./EldersReport"
import { MedicationReport } from "./MedicationReport"
import { PaymentsReport } from "./PaymentsReport"
import { TasksReport } from "./TasksReport"
import styles from "./dashboard.module.css"

const sections = {
  tasks: "Công việc",
  elders: "Người cao tuổi",
  medication: "Dùng thuốc",
  payments: "Thanh toán",
}
type Section = keyof typeof sections
const icons = {
  tasks: TaskDaily01Icon,
  elders: UserMultipleIcon,
  medication: Medicine02Icon,
  payments: Invoice01Icon,
}

export function DashboardWorkspace({
  userId,
  groupId,
  groupSelector,
}: {
  userId: string
  groupId: string | null
  groupSelector: ReactNode
}) {
  const [section, setSection] = useState<Section>("tasks")
  const [visited, setVisited] = useState<Section[]>(["tasks"])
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
  const panels = {
    tasks: (
      <TasksReport
        resource={reports.tasks}
        overdue={reports.overdue}
        range={filter.range}
      />
    ),
    elders: <EldersReport resource={scoped.elders} />,
    medication: (
      <MedicationReport resource={scoped.medication} range={filter.range} />
    ),
    payments: (
      <PaymentsReport
        resource={scoped.payments}
        range={filter.range}
        isOwner={reports.isOwner}
      />
    ),
  }
  return (
    <div className="min-w-0 space-y-4">
      <DashboardFilters
        groupSelector={groupSelector}
        filter={filter}
        today={today}
        refreshing={refreshing}
        refresh={reports.refresh}
      />
      <DashboardOverview reports={scoped} isOwner={reports.isOwner} />
      <div className={styles.reports}>
        <TabNavigation
          items={sections}
          value={section}
          onValueChange={(next) => {
            setSection(next)
            setVisited((current) =>
              current.includes(next) ? current : [...current, next]
            )
          }}
          icons={icons}
          label="Các mục báo cáo"
          idPrefix="dashboard"
          className={styles.tabs}
          tabClassName={styles.tab}
        />
        {(Object.keys(sections) as Section[]).map((id) => (
          <div
            key={id}
            id={`dashboard-panel-${id}`}
            role="tabpanel"
            aria-labelledby={`dashboard-tab-${id}`}
            tabIndex={0}
            hidden={section !== id}
            className="min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {visited.includes(id) && <div key={scope}>{panels[id]}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
