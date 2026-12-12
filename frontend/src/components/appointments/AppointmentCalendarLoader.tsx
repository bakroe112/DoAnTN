"use client"

import dynamic from "next/dynamic"
import type { ComponentProps } from "react"
import { Skeleton } from "@/src/components/ui/skeleton"
import { CalendarBoundary } from "@/src/components/todos/TodoCalendarLoader"
import type AppointmentCalendar from "./AppointmentCalendar"

const Calendar = dynamic(() => import("./AppointmentCalendar"), {
  ssr: false,
  loading: () => (
    <Skeleton
      className="h-[650px] rounded-card"
      aria-label="Đang tải lịch hẹn"
    />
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
