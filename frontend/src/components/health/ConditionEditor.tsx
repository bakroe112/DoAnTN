import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { HealthCondition } from "@/lib/types/health"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { Checkbox } from "@/src/components/ui/checkbox"
import { EmptyState } from "@/src/components/ui/resource-state"

export const conditionLabels = {
  active: "Đang điều trị",
  controlled: "Ổn định",
  resolved: "Đã khỏi",
}

export function ConditionEditor({
  conditions,
  elderlyId,
  onChange,
}: {
  conditions: HealthCondition[]
  elderlyId: string
  onChange: (value: HealthCondition[]) => void
}) {
  function change(index: number, value: Partial<HealthCondition>) {
    onChange(conditions.map((c, i) => (i === index ? { ...c, ...value } : c)))
  }
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Bệnh lý và bệnh nền</h3>
        <Button
          type="button"
          variant="primary-outline"
          onClick={() =>
            onChange([
              ...conditions,
              {
                id: crypto.randomUUID(),
                elderly_id: elderlyId,
                name: "",
                is_chronic: false,
                status: "active",
                diagnosed_on: null,
                notes: "",
                archived: false,
              },
            ])
          }
        >
          Thêm bệnh lý
        </Button>
      </div>
      {!conditions.length && (
        <EmptyState description="Chưa cập nhật bệnh lý." />
      )}
      {conditions.map((condition, index) => (
        <fieldset
          key={condition.id}
          className="grid gap-3 card-background rounded-card border bg-card p-4 sm:grid-cols-2"
        >
          <FormField label="Tên bệnh *">
            <Input
              required
              value={condition.name}
              onChange={(e) => change(index, { name: e.target.value })}
            />
          </FormField>
          <FormField label="Tình trạng">
            <NativeSelect
              value={condition.status}
              onChange={(e) =>
                change(index, {
                  status: e.target.value as HealthCondition["status"],
                })
              }
            >
              {Object.entries(conditionLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Ngày phát hiện">
            <Input
              type="date"
              value={condition.diagnosed_on ?? ""}
              onChange={(e) =>
                change(index, { diagnosed_on: e.target.value || null })
              }
            />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={condition.is_chronic}
              onCheckedChange={(checked) =>
                change(index, { is_chronic: checked })
              }
            />
            Bệnh nền / bệnh mạn tính
          </label>
          <FormField className="sm:col-span-2" label="Ghi chú">
            <Textarea
              value={condition.notes}
              onChange={(e) => change(index, { notes: e.target.value })}
            />
          </FormField>
          <IconButton
            type="button"
            variant="destructive-outline"
            onClick={() => onChange(conditions.filter((_, i) => i !== index))}
            icon={Cancel01Icon}
            label={`Bỏ bệnh lý ${index + 1}`}
          />
        </fieldset>
      ))}
    </section>
  )
}
