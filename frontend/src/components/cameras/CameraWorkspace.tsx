"use client"

import { useRef, useState, type ReactNode } from "react"
import { useCameraCheck } from "@/lib/hooks/use-camera-check"
import { deleteCamera, updateCamera } from "@/lib/services/cameras"
import type { Camera } from "@/lib/types/camera"
import { Button } from "@/src/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  PersistentDialog,
} from "@/src/components/ui/dialog"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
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
  const lock = useRef(false)
  async function mutate(operation: () => Promise<unknown>) {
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
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật camera")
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{enabled.length} camera đang bật · {enabled.filter((camera) => camera.status === "online").length} có tín hiệu</p>
            {isOwner && <Button onClick={() => setEditor(null)}>Thêm camera</Button>}
          </div>
          {cameras.refreshError && <LoadError message={cameras.refreshError} retry={cameras.refresh} />}
          {cameras.data?.warning && <p role="status" className="text-sm text-muted-foreground">{cameras.data.warning}</p>}
          {error && !deleting && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="overflow-hidden rounded-xl border bg-card">
            <CameraGrid cameras={list} paused={Boolean(cameras.refreshError)} />
            <DetectTerminal events={events.data?.events ?? []} loading={events.loading}
              error={events.error ?? events.refreshError} />
          </div>
          {isOwner && <CameraManagement cameras={list} busy={busy} onEdit={setEditor}
            onToggle={(camera) => void mutate(() => updateCamera(camera.id, { enabled: !camera.enabled }))}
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
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Hủy</Button>
            <Button variant="destructive" disabled={busy} onClick={() => {
              if (deleting) void mutate(() => deleteCamera(deleting.id))
            }}>{busy ? "Đang xóa..." : "Xóa camera"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
