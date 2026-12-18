"use client"

import dynamic from "next/dynamic"
import type { ReactNode } from "react"
import { AnalyticsUpIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Card } from "@/src/components/ui/card"
import { LoadingState } from "@/src/components/ui/resource-state"
import styles from "./dashboard.module.css"

export interface ReportChartProps {
  title: string
  kind: "bar" | "doughnut"
  labels: string[]
  ranges?: string[]
  series: { label: string; values: number[] }[]
  money?: boolean
  hideLegend?: boolean
}
const CanvasChart = dynamic(() => import("./ReportCanvasChart"), {
  ssr: false,
  loading: () => (
    <LoadingState className="h-full">Đang tải biểu đồ</LoadingState>
  ),
})
export function ReportChart({ children, ...props }: ReportChartProps & { children?: ReactNode }) {
  return (
    <Card className={styles.card}>
      <h3 className={styles.cardTitle}>
        <HugeiconsIcon icon={AnalyticsUpIcon} aria-hidden="true" />
        {props.title}
      </h3>
      <div className={styles.cardBody}>
        <div className="relative h-72 min-w-0">
          <CanvasChart {...props} />
        </div>
        {children}
      </div>
    </Card>
  )
}
