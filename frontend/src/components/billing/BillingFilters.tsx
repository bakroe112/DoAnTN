import {
  Add01Icon,
  FilterHorizontalIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconButton } from "@/src/components/ui/icon-button"
import type { BillingFilter } from "@/lib/types/billing"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"

export function BillingFilters({
  filter,
  caregivers,
  busy,
  refreshing,
  canManage,
  canRecord,
  onChange,
  onRefresh,
  onCreate,
}: {
  filter: BillingFilter
  caregivers: [string, string][]
  busy: boolean
  refreshing: boolean
  canManage: boolean
  canRecord: boolean
  onChange: (patch: Partial<BillingFilter>) => void
  onRefresh: () => void
  onCreate: () => void
}) {
  return (
    <ProfilePanel
      title="Bộ lọc thanh toán"
      icon={FilterHorizontalIcon}
      heading="h2"
      bodyClassName="space-y-3"
    >
      <div className="flex flex-wrap items-end gap-3">
        <FormField label="Tháng thanh toán" className="w-full sm:w-auto">
          <Input
            type="month"
            min="0001-01"
            max="9998-12"
            value={filter.month}
            disabled={busy}
            onChange={(event) => onChange({ month: event.target.value })}
          />
        </FormField>
        <FormField label="Tháng làm việc" className="w-full sm:w-auto">
          <Input
            type="month"
            min="0001-01"
            max="9998-12"
            value={filter.workMonth}
            disabled={busy}
            onChange={(event) => onChange({ workMonth: event.target.value })}
          />
        </FormField>
        {canManage && (
          <FormField label="Người chăm sóc" className="w-full sm:w-56">
            <NativeSelect
              value={filter.caregiverId}
              disabled={busy}
              onChange={(event) =>
                onChange({ caregiverId: event.target.value })
              }
            >
              <option value="">Tất cả người chăm sóc</option>
              {caregivers.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        )}
        <Button
          variant="outline"
          disabled={busy}
          onClick={() =>
            onChange({ month: "", workMonth: "", caregiverId: "" })
          }
        >
          Tất cả thời gian
        </Button>
        <IconButton
          variant="outline"
          disabled={busy || refreshing}
          onClick={onRefresh}
          busyLabel={refreshing ? "Đang làm mới thanh toán..." : undefined}
          icon={RefreshIcon}
          label="Làm mới thanh toán"
        />
        {canManage && (
          <Button
            className="sm:ml-auto"
            disabled={busy || !canRecord}
            onClick={onCreate}
          >
            <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
            Ghi nhận thanh toán
          </Button>
        )}
      </div>
      {filter.workMonth && (
        <p className="text-xs text-muted-foreground">
          Theo kỳ chăm sóc giao với tháng đã chọn, không gồm khoản chưa ghi nhận
          kỳ. Số tiền giữ nguyên theo từng khoản thanh toán.
        </p>
      )}
    </ProfilePanel>
  )
}
