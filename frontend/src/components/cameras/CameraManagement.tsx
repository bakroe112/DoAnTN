import type { Camera } from "@/lib/types/camera"
import { Button } from "@/src/components/ui/button"

export function CameraManagement({ cameras, busy, onEdit, onToggle, onDelete }: {
  cameras: Camera[]; busy: boolean; onEdit: (camera: Camera) => void;
  onToggle: (camera: Camera) => void; onDelete: (camera: Camera) => void
}) {
  return (
    <details className="rounded-xl border bg-card px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">Quản lý camera ({cameras.length})</summary>
      <ul className="mt-3 divide-y">
        {!cameras.length && <li className="py-2 text-sm text-muted-foreground">Chưa thêm camera nào.</li>}
        {cameras.map((camera) => <li key={camera.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="max-w-64 truncate text-sm font-medium">{camera.name}</p>
            <p className="text-xs text-muted-foreground">{camera.source_type.toUpperCase()} · {camera.enabled ? "Đang bật" : "Đã tắt"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onEdit(camera)} aria-label={`Sửa ${camera.name}`}>Sửa</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onToggle(camera)}
              aria-label={`${camera.enabled ? "Tắt" : "Bật"} ${camera.name}`}>{camera.enabled ? "Tắt" : "Bật"}</Button>
            <Button size="sm" variant="destructive-outline" disabled={busy} onClick={() => onDelete(camera)}
              aria-label={`Xóa ${camera.name}`}>Xóa</Button>
          </div>
        </li>)}
      </ul>
    </details>
  )
}
