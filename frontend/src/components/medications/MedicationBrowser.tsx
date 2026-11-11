"use client"

import { useId, useState, type ComponentProps } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { FilterHorizontalIcon } from "@hugeicons/core-free-icons"
import type { MedicationLog } from "@/lib/types/medication"
import { emptyListFilters, emptyLogFilters } from "@/lib/medication-filters"
import type { MedicationGrouping } from "@/lib/medication-groups"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import { LoadError } from "@/src/components/ui/resource-state"
import { SkeletonList } from "@/src/components/ui/skeleton"
import {
  MedicationListFilterFields,
  MedicationLogFilterFields,
} from "./MedicationFilterFields"
import { MedicationList } from "./MedicationList"
import { MedicationLogView } from "./MedicationLogView"

type Props = Omit<
  ComponentProps<typeof MedicationList>,
  "filters" | "onReset" | "grouping" | "onGroupingChange"
> & {
  logs: MedicationLog[]
  loading: boolean
  error: string | null
}

export function MedicationBrowser({
  logs,
  loading,
  error,
  ...listProps
}: Props) {
  const [tab, setTab] = useState<"list" | "logs">("list")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [listFilters, setListFilters] = useState(emptyListFilters)
  const [logFilters, setLogFilters] = useState(emptyLogFilters)
  const [grouping, setGrouping] = useState<MedicationGrouping>("status")
  const id = useId()
  const filters = tab === "list" ? listFilters : logFilters
  const filterCount = Object.entries(filters).filter(
    ([key, value]) => key !== "search" && value !== "" && value !== "all"
  ).length
  const reset = () =>
    tab === "list"
      ? setListFilters(emptyListFilters)
      : setLogFilters(emptyLogFilters)
  const invalidRange =
    tab === "logs" &&
    !!logFilters.from &&
    !!logFilters.to &&
    logFilters.from > logFilters.to
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <TabNavigation
          items={{ list: "Danh sách thuốc", logs: "Lịch sử uống thuốc" }}
          value={tab}
          onValueChange={setTab}
          label="Quản lý thuốc"
          idPrefix={id}
          className="max-w-full"
        />
        <Button
          type="button"
          variant={filterCount ? "primary-outline" : "outline"}
          aria-expanded={filtersOpen}
          aria-controls={`${id}-filters`}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <HugeiconsIcon
            icon={FilterHorizontalIcon}
            size={16}
            aria-hidden="true"
          />
          Bộ lọc{filterCount > 0 && ` (${filterCount})`}
        </Button>
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel-${tab}`}
        aria-labelledby={`${id}-tab-${tab}`}
        className="space-y-4"
      >
        {filtersOpen && (
          <section
            id={`${id}-filters`}
            aria-label={`Bộ lọc ${tab === "list" ? "danh sách thuốc" : "lịch sử uống thuốc"}`}
            className="space-y-3 rounded-xl border border-primary/20 bg-primary/10 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">
                Bộ lọc{" "}
                {tab === "list" ? "danh sách thuốc" : "lịch sử uống thuốc"}
              </h2>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={reset}
              >
                Xóa bộ lọc
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {tab === "list" ? (
                <MedicationListFilterFields
                  value={listFilters}
                  onChange={setListFilters}
                  medications={listProps.medications}
                />
              ) : (
                <MedicationLogFilterFields
                  value={logFilters}
                  onChange={setLogFilters}
                />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {tab === "list"
                ? "Giai đoạn và nhóm lịch uống theo ngày đã chọn, mặc định là hôm nay. Ngày được đối chiếu với kế hoạch hiện tại."
                : "Lọc theo ngày hẹn uống. Thuốc dùng khi cần và dữ liệu cũ theo ngày thực tế hoặc ngày ghi nhận (giờ Việt Nam)."}
            </p>
            {invalidRange && (
              <p role="alert" className="text-sm text-destructive">
                Ngày kết thúc phải từ ngày bắt đầu trở đi.
              </p>
            )}
          </section>
        )}
        <Input
          type="search"
          aria-label={
            tab === "list" ? "Tìm kiếm thuốc" : "Tìm kiếm lịch sử uống thuốc"
          }
          placeholder="Tìm theo tên thuốc..."
          value={filters.search}
          onChange={(e) =>
            tab === "list"
              ? setListFilters({ ...listFilters, search: e.target.value })
              : setLogFilters({ ...logFilters, search: e.target.value })
          }
        />
        {error ? (
          <LoadError message={error} retry={() => void listProps.onChanged()} />
        ) : loading ? (
          <SkeletonList
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
            itemClassName="h-64 rounded-2xl"
          />
        ) : tab === "logs" ? (
          <MedicationLogView logs={logs} filters={logFilters} onReset={reset} />
        ) : (
          <MedicationList
            {...listProps}
            filters={listFilters}
            onReset={reset}
            grouping={grouping}
            onGroupingChange={setGrouping}
          />
        )}
      </div>
    </div>
  )
}
