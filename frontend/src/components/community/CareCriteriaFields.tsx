"use client"

import type { CareCriteria } from "@/lib/types/community"
import { CARE_REGIONS, CARE_SKILLS, SHIFTS, WEEKDAYS } from "@/lib/community/constants"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"

export function CareCriteriaFields({
  value,
  onChange,
  request = false,
}: {
  value: CareCriteria
  onChange: (value: CareCriteria) => void
  request?: boolean
}) {
  function set<K extends keyof CareCriteria>(key: K, next: CareCriteria[K]) {
    onChange({ ...value, [key]: next })
  }
  function toggle(key: "skills" | "slots", item: string) {
    set(
      key,
      value[key].includes(item)
        ? value[key].filter((s) => s !== item)
        : [...value[key], item]
    )
  }
  return (
    <fieldset className="space-y-4 rounded-card border p-4">
      <legend className="px-2 font-semibold">
        {request ? "Tiêu chí tìm người chăm sóc" : "Thông tin nhận chăm sóc"}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tỉnh / thành phố">
          <NativeSelect required value={value.region} onChange={(e) => set("region", e.target.value)}>
            <option value="" disabled>Chọn tỉnh / thành phố</option>
            {value.region && !CARE_REGIONS.includes(value.region) && (
              <option value={value.region}>{value.region} (đã lưu)</option>
            )}
            {CARE_REGIONS.map((region) => (
              <option key={region} value={region}>{region}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Địa bàn ưu tiên (phường/xã)">
          <Input
            maxLength={100}
            value={value.district}
            onChange={(e) => set("district", e.target.value)}
          />
        </FormField>
        <FormField
          label={request ? "Kinh nghiệm tối thiểu (năm)" : "Kinh nghiệm (năm)"}
        >
          <Input
            type="number"
            required
            min={0}
            max={100}
            value={value.years}
            onChange={(e) => set("years", Number(e.target.value))}
          />
        </FormField>
        <FormField label={request ? "Ngân sách tối đa (VNĐ)" : "Mức giá (VNĐ)"}>
          <Input
            type="number"
            required
            min={1}
            max={1000000000}
            value={value.rate || ""}
            onChange={(e) => set("rate", Number(e.target.value))}
          />
        </FormField>
        <FormField label="Đơn vị giá">
          <NativeSelect
            value={value.unit}
            onChange={(e) =>
              set("unit", e.target.value as CareCriteria["unit"])
            }
          >
            <option value="shift">Theo ca</option>
            <option value="hour">Theo giờ</option>
          </NativeSelect>
        </FormField>
        <FormField label="Từ ngày">
          <Input
            type="date"
            required={!value.dates_negotiable}
            value={value.from}
            onChange={(e) => set("from", e.target.value)}
          />
        </FormField>
        <FormField label="Đến ngày">
          <Input
            type="date"
            required={!value.dates_negotiable}
            min={value.from}
            value={value.to}
            onChange={(e) => set("to", e.target.value)}
          />
        </FormField>
        <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={value.dates_negotiable === true}
            onChange={(e) => set("dates_negotiable", e.target.checked)}
            className="size-4 accent-primary"
          />
          Có thể thương lượng ngày
        </label>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          {request ? "Kỹ năng bắt buộc" : "Kỹ năng của bạn"} (chọn ít nhất một)
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(CARE_SKILLS).map(([key, label]) => (
            <label
              key={key}
              className="flex min-h-10 items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={value.skills.includes(key)}
                onChange={() => toggle("skills", key)}
                className="size-4 accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          Lịch hằng tuần (giờ Việt Nam)
        </legend>
        <label className="mb-3 flex min-h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.schedule_negotiable === true}
            onChange={(e) => set("schedule_negotiable", e.target.checked)}
            className="size-4 accent-primary"
          />
          Có thể trao đổi lịch
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WEEKDAYS.map((day, i) => (
            <fieldset key={day} className="rounded-card border p-2">
              <legend className="px-1 text-sm font-medium">{day}</legend>
              {Object.entries(SHIFTS).map(([shift, label]) => (
                <label
                  key={shift}
                  className="flex min-h-10 items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={value.slots.includes(`${i + 1}:${shift}`)}
                    onChange={() => toggle("slots", `${i + 1}:${shift}`)}
                    className="size-4 accent-primary"
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </fieldset>
    </fieldset>
  )
}
