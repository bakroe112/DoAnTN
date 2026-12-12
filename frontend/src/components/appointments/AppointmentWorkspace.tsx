"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Add01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  appointmentTitle,
  type Appointment,
  type AppointmentDraft,
} from "@/lib/appointments"
import { useResource } from "@/lib/hooks/use-resource"
import {
  cancelAppointment,
  getAppointmentWorkspace,
  saveAppointment,
} from "@/lib/services/appointments"
import { todoToday } from "@/lib/todos"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
import { WorkPageHeader } from "@/src/components/todos/WorkPageHeader"
import { AppointmentForm } from "./AppointmentForm"
import { AppointmentSchedule } from "./AppointmentSchedule"

export function AppointmentWorkspace({
  userId,
  focusId,
  navigation,
  onClearFocus,
}: {
  userId: string
  focusId: string | null
  navigation: ReactNode
  onClearFocus: () => void
}) {
  const { data, error, loading, refresh, refreshing, refreshError } =
    useResource(userId, getAppointmentWorkspace, "Không thể tải lịch hẹn.")
  const [editor, setEditor] = useState<{
    appointment: Appointment | null
    date: string
    time: string | null
  } | null>(null)
  const [cancelling, setCancelling] = useState<Appointment | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const today = todoToday()
  const loadError = error ?? refreshError

  useEffect(() => {
    function refreshVisible() {
      if (document.visibilityState === "visible") refresh()
    }
    const interval = window.setInterval(refreshVisible, 30_000)
    window.addEventListener("focus", refreshVisible)
    document.addEventListener("visibilitychange", refreshVisible)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener("focus", refreshVisible)
      document.removeEventListener("visibilitychange", refreshVisible)
    }
  }, [refresh])

  function edit(
    appointment: Appointment | null,
    date = today,
    time: string | null = null
  ) {
    setMessage(null)
    setFailure(null)
    setEditor({ appointment, date, time })
  }

  async function mutate(action: () => Promise<unknown>, success: string) {
    if (busy) return
    setBusy(true)
    setFailure(null)
    try {
      await action()
      setEditor(null)
      setCancelling(null)
      setMessage(success)
      refresh()
    } catch (cause) {
      setFailure(
        errorMessage(cause, "Không thể cập nhật lịch hẹn. Vui lòng thử lại.")
      )
      refresh()
    } finally {
      setBusy(false)
    }
  }

  const rowProps = {
    userId,
    disabled: busy || refreshing,
    onEdit: edit,
    onCancel: (item: Appointment) => {
      setMessage(null)
      setFailure(null)
      setCancelling(item)
    },
  }

  return (
    <div className="workspace max-w-7xl space-y-5">
      <WorkPageHeader
        actions={
          <Button
            disabled={busy || !!loadError || !data?.elders.length}
            onClick={() => edit(null)}
          >
            <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
            Thêm lịch hẹn
          </Button>
        }
      />
      {navigation}
      <div
        id="work-panel-appointments"
        role="tabpanel"
        aria-labelledby="work-tab-appointments"
        className="space-y-5"
      >
        {loading && <PageLoading />}
        {loadError && <LoadError message={loadError} retry={refresh} />}
        {data && !refreshError && (
          <>
            <FeedbackMessage variant="success">{message}</FeedbackMessage>
            <AppointmentSchedule
              appointments={data.appointments}
              elders={data.elders}
              today={today}
              focusId={focusId}
              onClearFocus={onClearFocus}
              actions={rowProps}
              onCreate={(date, time) => edit(null, date, time)}
              onRefresh={refresh}
            />
          </>
        )}
      </div>
      {editor && (
        <AppointmentForm
          appointment={editor.appointment}
          elders={loadError ? [] : (data?.elders ?? [])}
          date={editor.date}
          time={editor.time}
          busy={busy}
          error={failure}
          onClose={() => setEditor(null)}
          onSave={(draft: AppointmentDraft) =>
            mutate(
              () =>
                saveAppointment(userId, editor.appointment?.id ?? null, draft),
              editor.appointment ? "Đã cập nhật lịch hẹn." : "Đã thêm lịch hẹn."
            )
          }
        />
      )}
      {cancelling && (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setCancelling(null)
          }}
          title="Hủy lịch hẹn?"
          description={`Bạn muốn hủy lịch “${appointmentTitle(cancelling)}”?`}
          confirmLabel="Hủy lịch hẹn"
          busy={busy}
          error={failure}
          onConfirm={() =>
            void mutate(
              () => cancelAppointment(userId, cancelling.id),
              "Đã hủy lịch hẹn."
            )
          }
        />
      )}
    </div>
  )
}
