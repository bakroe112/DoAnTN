import { useId } from "react"
import type { CameraSourceInput, CameraSourceType } from "@/lib/types/camera"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"

export function CameraSourceFields({ value, onChange }: {
  value: CameraSourceInput; onChange: (value: CameraSourceInput) => void
}) {
  const id = useId()
  const field = "grid gap-1.5 text-sm"
  return (
    <div className="space-y-3">
      <label className={field} htmlFor={`${id}-type`}>Loại kết nối
        <NativeSelect id={`${id}-type`} value={value.source_type}
          onChange={(event) => onChange({ ...value, source_type: event.target.value as CameraSourceType })}>
          <option value="rtsp">RTSP / RTSPS</option>
          <option value="onvif">ONVIF</option>
          <option value="mjpeg">HTTP / HTTPS MJPEG</option>
        </NativeSelect>
      </label>
      <label className={field} htmlFor={`${id}-address`}>IP hoặc URL luồng camera
        <Input id={`${id}-address`} required maxLength={2048} value={value.address} autoComplete="off"
          placeholder={value.source_type === "mjpeg" ? "http://192.168.1.20:8080/video" : "rtsp://192.168.1.20:8554/live"}
          onChange={(event) => onChange({ ...value, address: event.target.value })} />
      </label>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <label className={field} htmlFor={`${id}-port`}>Cổng
          <Input id={`${id}-port`} type="number" min={1} max={65535} value={value.port ?? ""} placeholder="Tự động"
            onChange={(event) => onChange({ ...value, port: event.target.value ? Number(event.target.value) : undefined })} />
        </label>
        <label className={field} htmlFor={`${id}-path`}>Đường dẫn (nếu cần)
          <Input id={`${id}-path`} value={value.path} maxLength={1024} placeholder="/live hoặc /video"
            onChange={(event) => onChange({ ...value, path: event.target.value })} />
        </label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={field} htmlFor={`${id}-username`}>Tài khoản camera
          <Input id={`${id}-username`} value={value.username} maxLength={256} autoComplete="off"
            onChange={(event) => onChange({ ...value, username: event.target.value })} />
        </label>
        <label className={field} htmlFor={`${id}-password`}>Mật khẩu camera
          <Input id={`${id}-password`} type="password" value={value.password} maxLength={256} autoComplete="new-password"
            onChange={(event) => onChange({ ...value, password: event.target.value })} />
        </label>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Test bằng điện thoại: dùng ứng dụng phát IP camera, bật RTSP hoặc MJPEG rồi sao chép URL vào đây.
        Điện thoại phát hình và máy backend cần cùng mạng. Lấy đúng cổng và đường dẫn trong ứng dụng.
      </p>
    </div>
  )
}
