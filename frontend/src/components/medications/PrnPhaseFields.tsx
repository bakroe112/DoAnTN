import type { MedicationPhase } from "@/lib/types/medication"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"

export function PrnPhaseFields({
  phase,
  onChange,
}: {
  phase: MedicationPhase
  onChange: (value: MedicationPhase) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-sm">
        Điều kiện sử dụng theo toa *
        <Input
          required
          value={phase.condition}
          onChange={(e) => onChange({ ...phase, condition: e.target.value })}
        />
      </label>
      <label className="space-y-1 text-sm">
        Liều mỗi lần *
        <Input
          required
          value={phase.dosage}
          placeholder="Nhập đúng liều được hướng dẫn"
          onChange={(e) => onChange({ ...phase, dosage: e.target.value })}
        />
      </label>
      <label className="space-y-1 text-sm">
        Tối đa số lần / ngày (nếu có)
        <Input
          type="number"
          min={1}
          step={1}
          value={phase.max_doses_per_day ?? ""}
          onChange={(e) =>
            onChange({
              ...phase,
              max_doses_per_day:
                e.target.value === "" ? null : Number(e.target.value),
            })
          }
        />
      </label>
      <label className="space-y-1 text-sm">
        Khoảng cách tối thiểu, giờ (nếu có)
        <Input
          type="number"
          min={0.01}
          step="any"
          value={phase.min_interval_hours ?? ""}
          onChange={(e) =>
            onChange({
              ...phase,
              min_interval_hours:
                e.target.value === "" ? null : Number(e.target.value),
            })
          }
        />
      </label>
      <label className="space-y-1 text-sm sm:col-span-2">
        Hướng dẫn
        <Textarea
          value={phase.instructions}
          onChange={(e) => onChange({ ...phase, instructions: e.target.value })}
        />
      </label>
      <p className="text-xs text-muted-foreground sm:col-span-2">
        Chỉ nhập giới hạn theo toa / hướng dẫn đã có. Thuốc dùng khi cần không
        được nhắc theo giờ.
      </p>
    </div>
  )
}
