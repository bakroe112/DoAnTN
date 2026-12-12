"use client"

import dynamic from "next/dynamic"
import type { ComponentProps } from "react"
import { LoadingState } from "@/src/components/ui/resource-state"
import { CalendarBoundary } from "@/src/components/todos/TodoCalendarLoader"
import type AppointmentCalendar from "./AppointmentCalendar"

const Calendar = dynamic(() => import("./AppointmentCalendar"), {
  ssr: false,
  loading: () => (
    <LoadingState className="h-[650px]">Đang tải lịch hẹn</LoadingState>
  ),
})

export function AppointmentCalendarLoader(
  props: ComponentProps<typeof AppointmentCalendar>
) {
  return (
    <CalendarBoundary label="Không thể hiển thị lịch hẹn.">
      <Calendar {...props} />
    </CalendarBoundary>
  )
}
