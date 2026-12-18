"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js"
import type { ChartOptions } from "chart.js"
import { Bar, Doughnut } from "react-chartjs-2"
import type { ReportChartProps } from "./ReportChart"
import { reportMoney, reportNumber } from "./report-format"

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
)

const fallbackPalette = {
  text: "#5c626b",
  grid: "#dedbd4",
  colors: ["#876321", "#6366f1", "#f59e0b", "#16a34a"],
}

export default function ReportCanvasChart({
  title,
  kind,
  labels,
  ranges,
  series,
  money,
  hideLegend,
}: ReportChartProps) {
  const { resolvedTheme } = useTheme()
  const [palette, setPalette] = useState(fallbackPalette)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const styles = getComputedStyle(document.documentElement)
      setPalette({
        text: styles.getPropertyValue("--muted-foreground").trim() || fallbackPalette.text,
        grid: styles.getPropertyValue("--border").trim() || fallbackPalette.grid,
        colors: [1, 2, 3, 4].map(
          (value, index) =>
            styles.getPropertyValue(`--chart-${value}`).trim() ||
            fallbackPalette.colors[index]
        ),
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [resolvedTheme])
  const format = money ? reportMoney : reportNumber
  const shared = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false as const,
    plugins: {
      legend: {
        display: !hideLegend,
        position: "bottom" as const,
        labels: { color: palette.text, boxWidth: 12, padding: 16 },
      },
      tooltip: {
        callbacks: {
          title: (items: { dataIndex: number }[]) =>
            ranges?.[items[0]?.dataIndex] ?? labels[items[0]?.dataIndex],
          label: (item: {
            dataset: { label?: string }
            parsed: unknown
            label: string
          }) => {
            const value =
              typeof item.parsed === "number"
                ? item.parsed
                : (item.parsed as { y: number }).y
            return `${kind === "doughnut" ? item.label : item.dataset.label}: ${format(value)}`
          },
        },
      },
    },
  }
  if (kind === "doughnut") {
    const options: ChartOptions<"doughnut"> = { ...shared, cutout: "72%" }
    return (
      <Doughnut
        role="img"
        aria-label={title}
        options={options}
        data={{
          labels,
          datasets: [
            {
              label: series[0].label,
              data: series[0].values,
              backgroundColor: palette.colors,
              borderWidth: 0,
              hoverOffset: 4,
            },
          ],
        }}
      />
    )
  }
  const options: ChartOptions<"bar"> = {
    ...shared,
    interaction: { mode: "index", intersect: false },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: {
          color: palette.text,
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 8,
        },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: palette.grid },
        ticks: {
          color: palette.text,
          precision: 0,
          callback: (value) =>
            money
              ? new Intl.NumberFormat("vi-VN", { notation: "compact" }).format(
                  Number(value)
                )
              : reportNumber(Number(value)),
        },
      },
    },
  }
  return (
    <Bar
      role="img"
      aria-label={title}
      options={options}
      data={{
        labels,
        datasets: series.map((item, index) => ({
          label: item.label,
          data: item.values,
          backgroundColor: palette.colors[index],
          borderRadius: 3,
          maxBarThickness: 36,
        })),
      }}
    />
  )
}
