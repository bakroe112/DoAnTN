"use client"

import dynamic from "next/dynamic"
import { Component, type ComponentProps, type ReactNode } from "react"
import { LoadError } from "@/src/components/ui/resource-state"
import { Skeleton } from "@/src/components/ui/skeleton"
import type TodoCalendar from "./TodoCalendar"

const Calendar = dynamic(() => import("./TodoCalendar"), {
  ssr: false,
  loading: () => (
    <Skeleton
      className="h-[650px] rounded-card"
      aria-label="Đang tải lịch công việc"
    />
  ),
})

export class CalendarBoundary extends Component<
  { children: ReactNode; label: string },
  { failed: boolean; attempt: number }
> {
  state = { failed: false, attempt: 0 }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <LoadError
          message={this.props.label}
          retry={() =>
            this.setState(({ attempt }) => ({
              failed: false,
              attempt: attempt + 1,
            }))
          }
        />
      )
    return <div key={this.state.attempt}>{this.props.children}</div>
  }
}

export function TodoCalendarLoader(props: ComponentProps<typeof TodoCalendar>) {
  return (
    <CalendarBoundary label="Không thể hiển thị lịch công việc.">
      <Calendar {...props} />
    </CalendarBoundary>
  )
}
