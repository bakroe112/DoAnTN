import type { ReactNode } from "react"
import { RefreshIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { useDashboardRange } from "@/lib/hooks/use-dashboard-range"
import { addDays, formatReportDate } from "@/lib/dashboard/dates"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"

export function DashboardFilters({
  groupSelector,
  filter,
  today,
  refreshing,
  refresh,
}: {
  groupSelector: ReactNode
  filter: ReturnType<typeof useDashboardRange>
  today: string
  refreshing: boolean
  refresh: () => void
}) {
  return (
    <Card className="space-y-3 p-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          filter.apply()
        }}
      >
        {groupSelector && <div className="min-w-0 basis-full sm:basis-52">{groupSelector}</div>}
        <FormField label="Khoảng báo cáo" htmlFor="dashboard-preset">
          <NativeSelect
            id="dashboard-preset"
            value={filter.preset}
            onChange={(event) => filter.changePreset(event.target.value)}
          >
            <option value="7">7 ngày gần nhất</option>
            <option value="30">30 ngày gần nhất</option>
            <option value="custom">Tùy chọn</option>
          </NativeSelect>
        </FormField>
        {filter.preset === "custom" && (
          <>
            <FormField label="Từ ngày" htmlFor="dashboard-from">
              <Input
                id="dashboard-from"
                type="date"
                value={filter.from}
                max={today}
                required
                onChange={(event) => filter.setFrom(event.target.value)}
              />
            </FormField>
            <FormField label="Đến ngày" htmlFor="dashboard-to">
              <Input
                id="dashboard-to"
                type="date"
                value={filter.to}
                max={today}
                required
                onChange={(event) => filter.setTo(event.target.value)}
              />
            </FormField>
            <Button type="submit" variant="primary-outline">
              Áp dụng
            </Button>
          </>
        )}
        <IconButton
          type="button"
          variant="outline"
          className="sm:ml-auto"
          disabled={refreshing}
          onClick={refresh}
          busyLabel={refreshing ? "Đang làm mới báo cáo..." : undefined}
          icon={RefreshIcon}
          label="Làm mới báo cáo"
        />
      </form>
      {filter.error && (
        <p role="alert" className="text-sm text-destructive">
          {filter.error}
        </p>
      )}
      <p className="text-meta text-muted-foreground tabular-nums">
        {formatReportDate(filter.range.from)} -{" "}
        {formatReportDate(addDays(filter.range.until, -1))}
      </p>
    </Card>
  )
}
