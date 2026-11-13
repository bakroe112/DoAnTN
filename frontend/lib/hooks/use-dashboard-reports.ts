"use client"

import { useCallback, useEffect, useMemo, useRef } from "react"
import { useResource } from "./use-resource"
import { useDashboardGroupResource } from "./use-dashboard-group-resource"
import {
  getElderReport,
  getMedicationReport,
  getPaymentReport,
  getTaskReportRows,
  getOverdueReportRows,
  getReportAccess,
} from "../services/dashboard"
import { reportDate } from "../dashboard/dates"
import { summarizeTasks, summarizeOverdue } from "../dashboard/tasks"
import type { ReportRange } from "../types/dashboard"

export function useDashboardReports(
  userId: string,
  groupId: string | null,
  range: ReportRange,
  now: number
) {
  const today = reportDate(now)
  const membership = useResource(
    groupId ? JSON.stringify([userId, groupId]) : null,
    getReportAccess,
    "Không thể xác nhận quyền truy cập nhóm."
  )
  const allowed =
    membership.data && !membership.error && !membership.refreshError
  const base = allowed && groupId ? [userId, groupId] : null
  const elders = useDashboardGroupResource(
    base ? JSON.stringify([...base, null, today]) : null,
    getElderReport,
    "Không thể tải thống kê người cao tuổi.",
    membership.refresh
  )
  const medication = useDashboardGroupResource(
    base ? JSON.stringify([...base, range]) : null,
    getMedicationReport,
    "Không thể tải báo cáo dùng thuốc.",
    membership.refresh
  )
  const payments = useDashboardGroupResource(
    base ? JSON.stringify([...base, range]) : null,
    getPaymentReport,
    "Không thể tải báo cáo thanh toán.",
    membership.refresh
  )
  const taskRows = useResource(
    JSON.stringify([userId, range]),
    getTaskReportRows,
    "Không thể tải công việc cá nhân."
  )
  const overdueRows = useResource(
    JSON.stringify([userId, today]),
    getOverdueReportRows,
    "Không thể tải công việc quá hạn toàn bộ."
  )
  const tasks = {
    ...taskRows,
    data: useMemo(
      () => (taskRows.data ? summarizeTasks(taskRows.data, range, now) : null),
      [taskRows.data, range, now]
    ),
  }
  const overdue = {
    ...overdueRows,
    data: useMemo(
      () => (overdueRows.data ? summarizeOverdue(overdueRows.data, now) : null),
      [overdueRows.data, now]
    ),
  }
  const refreshMembership = membership.refresh
  const refreshElders = elders.refresh
  const refreshMedication = medication.refresh
  const refreshPayments = payments.refresh
  const refreshTasks = tasks.refresh
  const refreshOverdue = overdue.refresh
  const refresh = useCallback(() => {
    refreshMembership()
    refreshElders()
    refreshMedication()
    refreshPayments()
    refreshTasks()
    refreshOverdue()
  }, [
    refreshMembership,
    refreshElders,
    refreshMedication,
    refreshPayments,
    refreshTasks,
    refreshOverdue,
  ])
  const previousDay = useRef(today)
  useEffect(() => {
    if (previousDay.current !== today) {
      previousDay.current = today
      refresh()
    }
  }, [today, refresh])
  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === "visible") refresh()
    }
    window.addEventListener("focus", resume)
    document.addEventListener("visibilitychange", resume)
    window.addEventListener("care-permissions-changed", refresh)
    return () => {
      window.removeEventListener("focus", resume)
      document.removeEventListener("visibilitychange", resume)
      window.removeEventListener("care-permissions-changed", refresh)
    }
  }, [refresh])
  return {
    elders,
    medication,
    payments,
    tasks,
    overdue,
    membership,
    refresh,
    isOwner: membership.data?.isOwner ?? false,
  }
}
