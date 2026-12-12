import type { ReactNode } from "react"
import { Loading03Icon, RefreshIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { useDashboardRange } from "@/lib/hooks/use-dashboard-range"
import { addDays, formatReportDate } from "@/lib/dashboard/dates"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import styles from "./dashboard.module.css"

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
    <Card role="region" aria-label="Bộ lọc báo cáo" className={styles.filters}>
      <form
        className={styles.filterForm}
        onSubmit={(event) => {
          event.preventDefault()
          filter.apply()
        }}
      >
        <div className={styles.filterBar}>
          {groupSelector}
          <FormField
            label="Khoảng báo cáo"
            htmlFor="dashboard-preset"
            className={styles.preset}
          >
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
          <p className={styles.filterRange}>
            <span className="sr-only">Khoảng ngày đang xem </span>
            {formatReportDate(filter.range.from)} -{" "}
            {formatReportDate(addDays(filter.range.until, -1))}
          </p>
          <Button
            type="button"
            variant="outline"
            className={styles.refresh}
            disabled={refreshing}
            onClick={refresh}
            aria-busy={refreshing}
            aria-label={refreshing ? "Đang làm mới báo cáo" : "Làm mới báo cáo"}
          >
            <HugeiconsIcon
              icon={refreshing ? Loading03Icon : RefreshIcon}
              className={refreshing ? "motion-safe:animate-spin" : undefined}
              aria-hidden="true"
            />
          </Button>
        </div>
        {filter.preset === "custom" && (
          <div className={styles.customDates}>
            <FormField label="Từ ngày" htmlFor="dashboard-from">
              <Input
                id="dashboard-from"
                type="date"
                value={filter.from}
                max={today}
                required
                aria-invalid={Boolean(filter.error)}
                aria-describedby={
                  filter.error ? "dashboard-range-error" : undefined
                }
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
                aria-invalid={Boolean(filter.error)}
                aria-describedby={
                  filter.error ? "dashboard-range-error" : undefined
                }
                onChange={(event) => filter.setTo(event.target.value)}
              />
            </FormField>
            <Button type="submit" variant="primary-outline" className={styles.apply}>
              Áp dụng
            </Button>
          </div>
        )}
        {filter.error && (
          <p
            id="dashboard-range-error"
            role="alert"
            className="text-sm text-danger-ink"
          >
            {filter.error}
          </p>
        )}
      </form>
    </Card>
  )
}
