"use client"

import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { isAppointmentId } from "@/lib/appointments"
import { AppointmentWorkspace } from "@/src/components/appointments/AppointmentWorkspace"
import { TodoWorkspace } from "@/src/components/todos/TodoWorkspace"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"

export default function TodosPage() {
  const auth = useCurrentUser()
  const search = useSearchParams()
  const tab = search.get("tab") === "appointments" ? "appointments" : "tasks"
  const pendingTabFocus = useRef<typeof tab | null>(null)
  useEffect(() => {
    if (pendingTabFocus.current === tab) {
      document.getElementById(`work-tab-${tab}`)?.focus()
      pendingTabFocus.current = null
    }
  }, [tab])
  if (auth.loading) return <PageLoading />
  if (auth.error)
    return (
      <LoadError className="m-6" message={auth.error} retry={auth.refresh} />
    )
  if (!auth.user)
    return (
      <EmptyState
        className="p-6"
        description="Vui lòng đăng nhập để quản lý công việc cá nhân."
      />
    )
  const appointmentId = search.get("appointmentId")
  const navigation = (
    <TabNavigation
      items={{ tasks: "Việc cá nhân", appointments: "Lịch hẹn" }}
      label="Công việc"
      idPrefix="work"
      value={tab}
      onValueChange={(next) => {
        if (next !== tab) {
          pendingTabFocus.current = next
          window.history.pushState(null, "", next === "appointments" ? "/todos?tab=appointments" : "/todos")
        }
      }}
    />
  )
  if (tab === "appointments") {
    return (
      <AppointmentWorkspace
        key={auth.user.id}
        userId={auth.user.id}
        navigation={navigation}
        focusId={
          isAppointmentId(appointmentId) ? appointmentId.toLowerCase() : null
        }
        onClearFocus={() =>
          window.history.replaceState(null, "", "/todos?tab=appointments")
        }
      />
    )
  }
  return (
    <TodoWorkspace
      key={auth.user.id}
      userId={auth.user.id}
      navigation={navigation}
    />
  )
}
