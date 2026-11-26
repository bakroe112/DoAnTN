"use client"

import { useRef, useState } from "react"
import type { Camera, CameraSourceInput } from "@/lib/types/camera"
import { addCamera, testCamera, updateCamera } from "@/lib/services/cameras"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { CameraSourceFields } from "./CameraSourceFields"

export function CameraForm({ groupId, camera, disabled, onSaved }: {
  groupId: string
  camera: Camera | null
  disabled: boolean
  onSaved: () => void
}) {
  const [name, setName] = useState(camera?.name ?? "")
  const [changeSource, setChangeSource] = useState(!camera)
  const [source, setSource] = useState<CameraSourceInput>({
    source_type: camera?.source_type ?? "rtsp", address: "", path: "", username: "", password: "",
  })
  const [pending, setPending] = useState<"save" | "test" | null>(null)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  const lock = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  async function run(kind: "save" | "test") {
    if (disabled || lock.current || !form.current?.reportValidity()) return
    if (!name.trim()) { setMessage({ error: true, text: "Tên camera không được để trống" }); return }
    lock.current = true
    setPending(kind)
    setMessage(null)
    try {
      if (kind === "test") {
        const result = await testCamera(groupId, source)
        setMessage({ error: false, text: result.message })
      } else {
        if (camera) await updateCamera(camera.id, { name: name.trim(), ...(changeSource ? { source } : {}) })
        else await addCamera(groupId, name.trim(), source)
        onSaved()
      }
    } catch (error) {
      setMessage({
        error: true,
        text: errorMessage(error, kind === "test"
          ? "Không thể kiểm tra kết nối camera. Vui lòng thử lại."
          : "Không thể lưu camera. Vui lòng thử lại."),
      })
    } finally {
      lock.current = false
      setPending(null)
    }
  }
  return (
    <form ref={form} onSubmit={(event) => { event.preventDefault(); void run("save") }} className="space-y-4">
      <fieldset disabled={pending !== null} className="space-y-4">
        <label className="grid gap-1.5 text-sm">Tên camera
          <Input required maxLength={80} value={name} placeholder="Ví dụ: Phòng khách"
            onChange={(event) => setName(event.target.value)} />
        </label>
        {camera && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={changeSource} onChange={(event) => setChangeSource(event.target.checked)} />
          Thay đổi nguồn kết nối
        </label>}
        {changeSource && <CameraSourceFields value={source} onChange={(value) => { setSource(value); setMessage(null) }} />}
      </fieldset>
      {message && <p role={message.error ? "alert" : "status"}
        className={`text-sm ${message.error ? "text-destructive" : "text-primary"}`}>{message.text}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {changeSource && <Button type="button" variant="outline" disabled={disabled || pending !== null} onClick={() => void run("test")}>
          {pending === "test" ? "Đang kiểm tra..." : "Kiểm tra kết nối"}
        </Button>}
        <Button type="submit" disabled={disabled || pending !== null}>{pending === "save" ? "Đang lưu..." : "Lưu camera"}</Button>
      </div>
    </form>
  )
}
