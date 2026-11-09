import type { HealthCondition } from "@/lib/types/health"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"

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
        <p className="text-sm text-muted-foreground">Chưa cập nhật bệnh lý.</p>
      )}
      {conditions.map((condition, index) => (
        <fieldset
          key={condition.id}
          className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2"
        >
          <label className="space-y-1 text-sm">
            Tên bệnh *
            <Input
              required
              value={condition.name}
              onChange={(e) => change(index, { name: e.target.value })}
            />
          </label>
          <label className="space-y-1 text-sm">
            Tình trạng
            <select
              value={condition.status}
              className="block h-9 w-full rounded-lg border bg-background px-3"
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
            </select>
          </label>
          <label className="space-y-1 text-sm">
            Ngày phát hiện
            <Input
              type="date"
              value={condition.diagnosed_on ?? ""}
              onChange={(e) =>
                change(index, { diagnosed_on: e.target.value || null })
              }
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={condition.is_chronic}
              onChange={(e) => change(index, { is_chronic: e.target.checked })}
            />
            Bệnh nền / bệnh mạn tính
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            Ghi chú
            <Textarea
              value={condition.notes}
              onChange={(e) => change(index, { notes: e.target.value })}
            />
          </label>
          <Button
            type="button"
            variant="destructive-outline"
            onClick={() => onChange(conditions.filter((_, i) => i !== index))}
          >
            Bỏ khỏi danh sách hiện tại
          </Button>
        </fieldset>
      ))}
    </section>
  )
}
