import type { ElderlyProfile } from "@/lib/types/care-group"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"

export function initialElderlyForm(profile?: ElderlyProfile | null) {
  return {
    full_name: profile?.full_name ?? "",
    date_of_birth: profile?.date_of_birth ?? "",
    gender: profile?.gender ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    daily_habits: profile?.daily_habits ?? "",
    notes: profile?.notes ?? "",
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
  ["daily_habits", "Thói quen hàng ngày"],
  ["notes", "Ghi chú"],
] as const

export function ElderlyFormFields({
  data,
  onChange,
  nameError,
}: {
  data: FormData
  onChange: (data: FormData) => void
  nameError?: string | null
}) {
  return (
    <div className="space-y-4">
      {fields.map(([key, label, type]) => {
        const error = key === "full_name" ? nameError : null
        return (
          <div key={key} className="space-y-2">
            <FormField className="space-y-2" label={label} htmlFor={key}>
              <Input
                id={key}
                type={type}
                value={data[key]}
                required={key === "full_name"}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${key}-error` : undefined}
                onChange={(event) =>
                  onChange({ ...data, [key]: event.target.value })
                }
              />
            </FormField>
            <FeedbackMessage id={`${key}-error`}>{error}</FeedbackMessage>
          </div>
        )
      })}
      <FormField className="space-y-2" label="Giới tính" htmlFor="gender">
        <NativeSelect
          id="gender"
          value={data.gender}
          onChange={(event) =>
            onChange({ ...data, gender: event.target.value })
          }
        >
          <option value="">Chọn</option>
          <option value="male">Nam</option>
          <option value="female">Nữ</option>
          <option value="other">Khác</option>
        </NativeSelect>
      </FormField>
      {textareas.map(([key, label]) => (
        <FormField key={key} className="space-y-2" label={label} htmlFor={key}>
          <Textarea
            id={key}
            value={data[key]}
            rows={2}
            onChange={(event) =>
              onChange({ ...data, [key]: event.target.value })
            }
          />
        </FormField>
      ))}
    </div>
  )
}
