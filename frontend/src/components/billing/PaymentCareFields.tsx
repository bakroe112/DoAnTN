import {
  billingUnits,
  type BillingUnit,
  type PaymentDraft,
} from "@/lib/types/billing"
import { changePaymentUnit } from "@/lib/billing"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"

export function PaymentCareFields({
  draft,
  onChange,
}: {
  draft: PaymentDraft
  onChange: (patch: Partial<PaymentDraft>) => void
}) {
  const monthly = draft.billing_unit === "month"
  const daily = draft.billing_unit === "day"
  return (
    <>
      <FormField label="Cách tính công">
        <NativeSelect
          value={draft.billing_unit}
          onChange={(event) =>
            onChange(
              changePaymentUnit(draft, event.target.value as BillingUnit)
            )
          }
        >
          {Object.entries(billingUnits).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {monthly ? (
        <>
          <FormField label="Tháng lương">
            <Input
              required
              type="month"
              min="0001-01"
              max="9998-12"
              value={draft.payroll_month}
              onChange={(event) =>
                onChange({ payroll_month: event.target.value })
              }
            />
          </FormField>
          <FormField label="Tiền chăm sóc thỏa thuận kỳ này (VND)">
            <Input
              required
              type="number"
              min="1"
              max="1000000000"
              step="1"
              value={draft.unit_rate}
              onChange={(event) => onChange({ unit_rate: event.target.value })}
            />
          </FormField>
          <p className="text-xs text-muted-foreground">
            Nếu làm chưa đủ tháng, nhập số tiền đã thỏa thuận cho kỳ này. Không
            tự chia theo ngày.
          </p>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Kỳ chăm sóc từ ngày">
              <Input
                required
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                value={draft.period_start}
                onChange={(event) =>
                  onChange({ period_start: event.target.value })
                }
              />
            </FormField>
            <FormField label="Kỳ chăm sóc đến ngày">
              <Input
                required
                type="date"
                min={draft.period_start || "0001-01-01"}
                max="9999-12-31"
                value={draft.period_end}
                onChange={(event) =>
                  onChange({ period_end: event.target.value })
                }
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={daily ? "Số ngày công" : "Số giờ chăm sóc"}>
              <Input
                required
                type="number"
                min={daily ? "0.5" : "0.01"}
                max="10000"
                step={daily ? "0.5" : "0.01"}
                value={draft.quantity}
                onChange={(event) => onChange({ quantity: event.target.value })}
              />
            </FormField>
            <FormField
              label={daily ? "Đơn giá (VND/ngày)" : "Đơn giá (VND/giờ)"}
            >
              <Input
                required
                type="number"
                min="1"
                max="1000000000"
                step="1"
                value={draft.unit_rate}
                onChange={(event) =>
                  onChange({ unit_rate: event.target.value })
                }
              />
            </FormField>
          </div>
        </>
      )}
    </>
  )
}
