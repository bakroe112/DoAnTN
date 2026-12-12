import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { Appointment, AppointmentElder } from "@/lib/appointments"
import type { TodoCalendarPosition } from "@/lib/types/todo"
import { Button } from "@/src/components/ui/button"
import { EmptyState } from "@/src/components/ui/resource-state"
import { TodoViewMode } from "@/src/components/todos/TodoViewMode"
import { AppointmentCalendarLoader } from "./AppointmentCalendarLoader"
import {
  AppointmentList,
  AppointmentRow,
  type AppointmentRowActions,
} from "./AppointmentList"

export function AppointmentSchedule({
  appointments,
  elders,
  today,
  focusId,
  onClearFocus,
  actions,
  onCreate,
  onRefresh,
}: {
  appointments: Appointment[]
  elders: AppointmentElder[]
  today: string
  focusId: string | null
  onClearFocus: () => void
  actions: AppointmentRowActions
  onCreate: (date: string, time: string | null) => void
  onRefresh: () => void
}) {
  const focusRef = useRef<HTMLElement>(null)
  const [mode, setMode] = useState<"list" | "calendar">("list")
  const [position, setPosition] = useState<TodoCalendarPosition | null>(null)
  const byId = useMemo(
    () => new Map(elders.map((elder) => [elder.id, elder])),
    [elders]
  )
  const items = useMemo(
    () => appointments.filter((item) => byId.has(item.elderly_id)),
    [appointments, byId]
  )
  const focused = items.find((item) => item.id === focusId)
  const focusElder = focused && byId.get(focused.elderly_id)
  const rest = items.filter((item) => item.id !== focused?.id)
  const upcoming = rest.filter((item) => item.scheduled_date >= today)
  const past = rest.filter((item) => item.scheduled_date < today).reverse()
  const changePosition = useCallback((next: TodoCalendarPosition) => {
    setPosition((current) =>
      current?.date === next.date && current.view === next.view ? current : next
    )
  }, [])

  useEffect(() => {
    if (focusId) focusRef.current?.focus()
  }, [focusId])

  return (
    <>
      {focusId && (
        <section
          tabIndex={-1}
          ref={focusRef}
          className="space-y-2 rounded-card outline-primary"
          aria-label="Lịch hẹn từ thông báo"
        >
          {focused && focusElder ? (
            <AppointmentRow
              appointment={focused}
              elder={focusElder}
              {...actions}
            />
          ) : (
            <EmptyState description="Lịch hẹn không còn khả dụng." />
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setMode("list")
              onClearFocus()
            }}
          >
            Trở về danh sách lịch hẹn
          </Button>
        </section>
      )}
      {elders.length ? (
        <>
          <TodoViewMode
            label="Chế độ hiển thị lịch hẹn"
            value={mode}
            onChange={setMode}
          />
          {mode === "calendar" ? (
            <AppointmentCalendarLoader
              appointments={items}
              elders={byId}
              today={today}
              focusDate={focused?.scheduled_date}
              position={position}
              actions={actions}
              onPositionChange={changePosition}
              onCreate={onCreate}
              onRefresh={onRefresh}
            />
          ) : (
            <>
              <section
                className="space-y-3"
                aria-labelledby="upcoming-appointments"
              >
                <h2
                  id="upcoming-appointments"
                  className="text-lg font-semibold"
                >
                  Lịch hẹn sắp tới
                </h2>
                <AppointmentList
                  items={upcoming}
                  elders={byId}
                  empty="Chưa có lịch hẹn sắp tới."
                  {...actions}
                />
              </section>
              {past.length > 0 && (
                <details className="space-y-3">
                  <summary className="cursor-pointer font-semibold">
                    Lịch hẹn đã qua
                  </summary>
                  <AppointmentList
                    items={past}
                    elders={byId}
                    empty="Chưa có lịch hẹn đã qua."
                    {...actions}
                  />
                </details>
              )}
            </>
          )}
        </>
      ) : (
        <EmptyState description="Bạn chưa có hồ sơ người cao tuổi để đặt lịch hẹn." />
      )}
    </>
  )
}
