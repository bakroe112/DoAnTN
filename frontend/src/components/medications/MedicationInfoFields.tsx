import type { CreateMedicationPayload } from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getHealthRecord } from "@/lib/services/health"
import { useResource } from "@/lib/hooks/use-resource"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"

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
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm">
        Người cao tuổi *
        <select
          required
          disabled={editing}
          value={data.elderly_id}
          className="block h-9 w-full rounded-lg border bg-background px-3"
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
        </select>
      </label>
      <label className="space-y-1 text-sm">
        Cách dùng
        <select
          disabled={editing}
          value={data.use_mode}
          className="block h-9 w-full rounded-lg border bg-background px-3"
          onChange={(e) =>
            onChange({
              ...data,
              use_mode: e.target.value as CreateMedicationPayload["use_mode"],
            })
          }
        >
          <option value="scheduled">Theo lịch cố định</option>
          <option value="as_needed">Dùng khi cần</option>
        </select>
      </label>
      <label className="space-y-1 text-sm">
        Tên thuốc *
        <Input
          required
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
        />
      </label>
      <label className="space-y-1 text-sm">
        Hàm lượng
        <Input
          value={data.strength}
          placeholder="VD: 500 mg / viên"
          onChange={(e) => onChange({ ...data, strength: e.target.value })}
        />
      </label>
      <label className="space-y-1 text-sm sm:col-span-2">
        Mục đích sử dụng / dùng cho bệnh gì *
        <Textarea
          required
          value={data.indication}
          onChange={(e) => onChange({ ...data, indication: e.target.value })}
        />
      </label>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="mb-2 text-sm">
          Liên kết bệnh lý trong hồ sơ (tùy chọn)
        </legend>
        {health.loading ? (
          <p className="text-xs">Đang tải bệnh lý...</p>
        ) : health.error ? (
          <p role="alert" className="text-xs text-destructive">
            {health.error}
          </p>
        ) : !health.data?.conditions.length ? (
          <p className="text-xs text-muted-foreground">
            Chưa có bệnh lý được cập nhật trong hồ sơ sức khỏe.
          </p>
        ) : (
          health.data.conditions.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={data.condition_ids.includes(c.id)}
                onChange={(e) =>
                  onChange({
                    ...data,
                    condition_ids: e.target.checked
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
        <label key={key} className="space-y-1 text-sm">
          {label}
          <Input
            value={data[key]}
            onChange={(e) => onChange({ ...data, [key]: e.target.value })}
          />
        </label>
      ))}
      <label className="space-y-1 text-sm">
        Ngày kê đơn
        <Input
          type="date"
          value={data.prescribed_on ?? ""}
          onChange={(e) =>
            onChange({ ...data, prescribed_on: e.target.value || null })
          }
        />
      </label>
    </div>
  )
}
