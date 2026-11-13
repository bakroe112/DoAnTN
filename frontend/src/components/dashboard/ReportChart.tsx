"use client"

import dynamic from "next/dynamic"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"

export interface ReportChartProps {
  title: string
  kind: "bar" | "doughnut"
  labels: string[]
  ranges?: string[]
  series: { label: string; values: number[] }[]
  money?: boolean
}
const CanvasChart = dynamic(() => import("./ReportCanvasChart"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-72 w-full" aria-label="Đang tải biểu đồ" />
  ),
})
export function ReportChart(props: ReportChartProps) {
  return (
    <Card className="min-w-0 space-y-4 overflow-hidden p-5">
      <h3 className="font-medium">{props.title}</h3>
      <div className="relative h-72 min-w-0">
        <CanvasChart {...props} />
      </div>
    </Card>
  )
}
