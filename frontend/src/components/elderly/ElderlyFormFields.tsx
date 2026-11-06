import type { ElderlyProfile } from "@/lib/types/care-group"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { Textarea } from "@/src/components/ui/textarea"

export function initialElderlyForm(profile?: ElderlyProfile | null) {
  return {
    full_name: profile?.full_name ?? "",
    date_of_birth: profile?.date_of_birth ?? "",
    gender: profile?.gender ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    notes: profile?.notes ?? "",
    health_conditions: profile?.health_conditions ?? "",
    emergency_contact: profile?.emergency_contact ?? "",
  }
}

type FormData = ReturnType<typeof initialElderlyForm>

const fields = [
  ["full_name", "Họ tên *", "text"],
  ["date_of_birth", "Ngày sinh", "date"],
  ["phone", "Điện thoại", "tel"],
  ["emergency_contact", "Liên lạc khẩn cấp", "text"],
] as const
const textareas = [
  ["address", "Địa chỉ"],
  ["health_conditions", "Tình trạng sức khỏe"],
  ["notes", "Ghi chú"],
] as const

export function ElderlyFormFields({
  data,
  onChange,
}: {
  data: FormData
  onChange: (data: FormData) => void
}) {
  return (
    <div className="space-y-4">
      {fields.map(([key, label, type]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={key}>{label}</Label>
          <Input
            id={key}
            type={type}
            value={data[key]}
            required={key === "full_name"}
            onChange={(event) =>
              onChange({ ...data, [key]: event.target.value })
            }
          />
        </div>
      ))}
      <div className="space-y-2">
        <Label htmlFor="gender">Giới tính</Label>
        <select
          id="gender"
          value={data.gender}
          onChange={(event) =>
            onChange({ ...data, gender: event.target.value })
          }
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="">Chọn</option>
          <option value="male">Nam</option>
          <option value="female">Nữ</option>
          <option value="other">Khác</option>
        </select>
      </div>
      {textareas.map(([key, label]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={key}>{label}</Label>
          <Textarea
            id={key}
            value={data[key]}
            rows={2}
            onChange={(event) =>
              onChange({ ...data, [key]: event.target.value })
            }
          />
        </div>
      ))}
    </div>
  )
}
