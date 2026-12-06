"use client"

import { useRef, useState, type ReactNode } from "react"
import { useCameraCheck } from "@/lib/hooks/use-camera-check"
import { deleteCamera, updateCamera } from "@/lib/services/cameras"
import type { Camera } from "@/lib/types/camera"
import { Button } from "@/src/components/ui/button"
import { PageHeader } from "@/src/components/ui/page-header"
import { Callout } from "@/src/components/shared/callout"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { useErrorToast } from "@/src/components/notifications/error-toasts"
import { errorMessage } from "@/lib/utils/error-message"
import { CameraForm } from "./CameraForm"
import { CameraGrid } from "./CameraGrid"
import { CameraManagement } from "./CameraManagement"
import { DetectTerminal } from "./DetectTerminal"

export function CameraWorkspace({
  groupId,
  isOwner,
  accessError,
}: {
  groupId: string
  isOwner: boolean
  accessError: ReactNode
}) {
  const { cameras, events } = useCameraCheck(groupId)
  const [editor, setEditor] = useState<Camera | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Camera | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const showErrorToast = useErrorToast()
  const lock = useRef(false)
  async function mutate(operation: () => Promise<unknown>, onError: (cause: unknown) => void) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError(null)
    try {
      await operation()
      setDeleting(null)
      cameras.refresh()
      events.refresh()
    } catch (cause) {
      onError(cause)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const list = cameras.data?.cameras ?? []
  const enabled = list.filter((camera) => camera.enabled)
  return (
    <div className="space-y-4">
      {accessError ? null : cameras.loading ? (
        <PageLoading />
      ) : cameras.error ? (
        <LoadError message={cameras.error} retry={cameras.refresh} />
      ) : (
        <>
          <PageHeader
            as="h2"
            title="Camera của nhóm"
            description={`${enabled.length} camera đang bật · ${enabled.filter((camera) => camera.status === "online").length} có tín hiệu`}
            descriptionClassName="tabular-nums"
            actions={isOwner && <Button onClick={() => setEditor(null)}>Thêm camera</Button>}
          />
          {cameras.refreshError && <LoadError message={cameras.refreshError} retry={cameras.refresh} />}
          {cameras.data?.warning && <Callout tone="warning" role="status"><p>{cameras.data.warning}</p></Callout>}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)]">
            <div className="overflow-hidden rounded-card border bg-card">
            <CameraGrid cameras={list} paused={Boolean(cameras.refreshError)} />
            </div>
            <DetectTerminal events={events.data?.events ?? []} loading={events.loading}
              error={events.error ?? events.refreshError} retry={events.refresh} />
          </div>
          {isOwner && <CameraManagement cameras={list} busy={busy} onEdit={setEditor}
            onToggle={(camera) => void mutate(
              () => updateCamera(camera.id, { enabled: !camera.enabled }),
              (cause) => showErrorToast(
                camera.enabled ? "Không thể tắt camera" : "Không thể bật camera",
                errorMessage(cause, "Vui lòng thử lại.")
              )
            )}
            onDelete={(camera) => { setError(null); setDeleting(camera) }} />}
        </>
      )}
      <PersistentDialog
        open={isOwner && editor !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditor(undefined)
        }}
      >
        <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogTitle>{editor ? "Sửa camera" : "Thêm camera"}</DialogTitle>
          <DialogDescription>Kết nối camera của nhóm bằng IP hoặc URL phát hình.</DialogDescription>
          {accessError}
          {editor !== undefined && (
            <CameraForm
              key={editor?.id ?? "new"}
              groupId={groupId}
              camera={editor}
              disabled={Boolean(accessError)}
              onSaved={() => {
                setEditor(undefined)
                cameras.refresh()
              }}
            />
          )}
        </DialogContent>
      </PersistentDialog>
      <Dialog open={isOwner && !accessError && deleting !== null} onOpenChange={(open) => { if (!open && !busy) setDeleting(null) }}>
        <DialogContent>
          <DialogTitle>Xóa camera?</DialogTitle>
          <DialogDescription>Camera {deleting?.name} sẽ được ngắt kết nối. Lịch sử phát hiện được giữ lại.</DialogDescription>
          <FeedbackMessage>{error}</FeedbackMessage>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Hủy</Button>
            <Button variant="destructive" disabled={busy} onClick={() => {
              if (deleting) void mutate(
                () => deleteCamera(deleting.id),
                (cause) => setError(errorMessage(cause, "Không thể xóa camera. Vui lòng thử lại."))
              )
            }}>{busy ? "Đang xóa..." : "Xóa camera"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
