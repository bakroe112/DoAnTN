"use client"

import dynamic from "next/dynamic"
import { Component, type ComponentProps, type ReactNode } from "react"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import type MedicationCalendar from "./MedicationCalendar"

const Calendar = dynamic(() => import("./MedicationCalendar"), {
  ssr: false,
  loading: () => (
    <LoadingState className="h-[650px]">Đang tải lịch uống thuốc</LoadingState>
  ),
})

class CalendarBoundary extends Component<
  { children: ReactNode },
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
          message="Không thể hiển thị lịch uống thuốc."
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

export function MedicationCalendarLoader(
  props: ComponentProps<typeof MedicationCalendar>
) {
  return (
    <CalendarBoundary>
      <Calendar {...props} />
    </CalendarBoundary>
  )
}
