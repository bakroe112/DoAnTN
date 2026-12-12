import {
  CctvIcon,
  CctvOffIcon,
  Delete02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { Camera } from "@/lib/types/camera"

export function CameraManagement({ cameras, busy, onEdit, onToggle, onDelete }: {
  cameras: Camera[]; busy: boolean; onEdit: (camera: Camera) => void;
  onToggle: (camera: Camera) => void; onDelete: (camera: Camera) => void
}) {
  return (
    <details className="card-background rounded-card border bg-card px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">Quản lý camera ({cameras.length})</summary>
      <ul className="mt-3 divide-y">
        {!cameras.length && <li className="py-2 text-sm text-muted-foreground">Chưa thêm camera nào.</li>}
        {cameras.map((camera) => <li key={camera.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="max-w-64 truncate text-sm font-medium">{camera.name}</p>
            <p className="text-xs text-muted-foreground">{camera.source_type.toUpperCase()} · {camera.enabled ? "Đang bật" : "Đã tắt"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <IconButton
              size="icon-sm"
              variant="outline"
              disabled={busy}
              onClick={() => onEdit(camera)}
              icon={PencilEdit02Icon}
              label={`Sửa camera ${camera.name}`}
            />
            <IconButton
              size="icon-sm"
              variant="outline"
              disabled={busy}
              onClick={() => onToggle(camera)}
              icon={camera.enabled ? CctvOffIcon : CctvIcon}
              label={`${camera.enabled ? "Tắt" : "Bật"} camera ${camera.name}`}
            />
            <IconButton
              size="icon-sm"
              variant="destructive-outline"
              disabled={busy}
              onClick={() => onDelete(camera)}
              icon={Delete02Icon}
              label={`Xóa camera ${camera.name}`}
            />
          </div>
        </li>)}
      </ul>
    </details>
  )
}
