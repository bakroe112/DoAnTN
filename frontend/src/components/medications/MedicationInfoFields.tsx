import type { CreateMedicationPayload } from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getHealthRecord } from "@/lib/services/health"
import { useResource } from "@/lib/hooks/use-resource"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { Checkbox } from "@/src/components/ui/checkbox"
import { LoadingState, EmptyState } from "@/src/components/ui/resource-state"

export function MedicationInfoFields({
  data,
  onChange,
  profiles,
  editing,
}: {
  data: CreateMedicationPayload
  onChange: (value: CreateMedicationPayload) => void
  profiles: ElderlyProfile[]
  editing: boolean
}) {
  const health = useResource(
    data.elderly_id || null,
    getHealthRecord,
    "Không thể tải bệnh lý"
  )
  const isPackage = data.package_contents !== undefined
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Người cao tuổi *">
        <NativeSelect
          required
          disabled={editing}
          value={data.elderly_id}
          onChange={(e) =>
            onChange({ ...data, elderly_id: e.target.value, condition_ids: [] })
          }
        >
          <option value="">Chọn người cao tuổi</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Cách dùng">
        <NativeSelect
          disabled={editing || isPackage}
          value={data.use_mode}
          onChange={(e) =>
            onChange({
              ...data,
              use_mode: e.target.value as CreateMedicationPayload["use_mode"],
            })
          }
        >
          <option value="scheduled">Theo lịch cố định</option>
          <option value="as_needed">Dùng khi cần</option>
        </NativeSelect>
      </FormField>
      <FormField label={isPackage ? "Tên toa / gói thuốc *" : "Tên thuốc *"}>
        <Input
          required
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
        />
      </FormField>
      {isPackage ? (
        <FormField className="sm:col-span-2" label="Thuốc trong toa / gói (nếu biết)">
          <Textarea
            value={data.package_contents}
            onChange={(e) => onChange({ ...data, package_contents: e.target.value })}
          />
          <span className="block text-xs text-muted-foreground">
            Ghi mỗi thuốc một dòng, kèm hàm lượng hoặc số viên nếu có trên toa.
            Có thể để trống khi gói đã chia sẵn và bạn chưa biết thành phần.
          </span>
        </FormField>
      ) : (
        <FormField label="Hàm lượng">
          <Input
            value={data.strength}
            placeholder="VD: 500 mg / viên"
            onChange={(e) => onChange({ ...data, strength: e.target.value })}
          />
        </FormField>
      )}
      <FormField
        className="sm:col-span-2"
        label="Mục đích sử dụng / dùng cho bệnh gì *"
      >
        <Textarea
          required
          value={data.indication}
          onChange={(e) => onChange({ ...data, indication: e.target.value })}
        />
      </FormField>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="mb-2 text-sm">
          Liên kết bệnh lý trong hồ sơ (tùy chọn)
        </legend>
        {health.loading ? (
          <LoadingState compact>Đang tải bệnh lý</LoadingState>
        ) : health.error ? (
          <FeedbackMessage className="text-xs">{health.error}</FeedbackMessage>
        ) : !health.data?.conditions.length ? (
          <EmptyState
            className="text-xs"
            description="Chưa có bệnh lý được cập nhật trong hồ sơ sức khỏe."
          />
        ) : (
          health.data.conditions.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={data.condition_ids.includes(c.id)}
                onCheckedChange={(checked) =>
                  onChange({
                    ...data,
                    condition_ids: checked
                      ? [...data.condition_ids, c.id]
                      : data.condition_ids.filter((id) => id !== c.id),
                  })
                }
              />
              {c.name}
            </label>
          ))
        )}
      </fieldset>
      {(
        [
          ["doctor", "Bác sĩ kê đơn"],
          ["facility", "Cơ sở kê đơn"],
        ] as const
      ).map(([key, label]) => (
        <FormField key={key} label={label}>
          <Input
            value={data[key]}
            onChange={(e) => onChange({ ...data, [key]: e.target.value })}
          />
        </FormField>
      ))}
      <FormField label="Ngày kê đơn">
        <Input
          type="date"
          value={data.prescribed_on ?? ""}
          onChange={(e) =>
            onChange({ ...data, prescribed_on: e.target.value || null })
          }
        />
      </FormField>
    </div>
  )
}
