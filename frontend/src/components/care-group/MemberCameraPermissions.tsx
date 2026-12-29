import { getServiceClient } from "@/lib/services/client"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { SwitchField } from "@/src/components/ui/switch-field"

type CameraPermission = {
  camera_id: string
  camera_name: string
  can_view_live: boolean
}

export async function loadCameraPermissions(memberId: string): Promise<CameraPermission[]> {
  const { data, error } = await getServiceClient().rpc("get_member_camera_permissions", {
    p_member_id: memberId,
  })
  if (error) throw error
  return data
}

export function MemberCameraPermissions({
  cameras,
  loading,
  error,
  retry,
  draft,
  disabled,
  onChange,
}: {
  cameras: CameraPermission[]
  loading: boolean
  error: string | null
  retry: () => void
  draft: Record<string, boolean>
  disabled: boolean
  onChange: (id: string, checked: boolean) => void
}) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Camera
      </legend>
      {loading ? <LoadingState>Đang tải camera...</LoadingState> :
        error ? <LoadError message={error} retry={retry} /> :
        cameras.length ? cameras.map((camera) => (
          <SwitchField
            key={camera.camera_id}
            title={camera.camera_name}
            description="Cho phép xem trực tiếp"
            checked={draft[camera.camera_id] ?? camera.can_view_live}
            disabled={disabled}
            onCheckedChange={(checked) => onChange(camera.camera_id, checked)}
          />
        )) : <EmptyState description="Nhóm chưa có camera." />}
    </fieldset>
  )
}
