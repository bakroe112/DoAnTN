"use client"

import {
  Calendar03Icon,
  FilterHorizontalIcon,
  ListViewIcon,
} from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useId, useState, type ComponentProps } from "react"
import type { MedicationLog, ScheduledDose } from "@/lib/types/medication"
import type { MedicationCalendarPosition } from "@/lib/medication-calendar"
import { emptyListFilters, emptyLogFilters } from "@/lib/medication-filters"
import type { MedicationGrouping } from "@/lib/medication-groups"
import { Input } from "@/src/components/ui/input"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import { LoadError } from "@/src/components/ui/resource-state"
import { SkeletonList } from "@/src/components/ui/skeleton"
import { MedicationBrowserFilters } from "./MedicationBrowserFilters"
import { MedicationCalendarLoader } from "./MedicationCalendarLoader"
import { MedicationList } from "./MedicationList"
import { MedicationLogView } from "./MedicationLogView"
import { TodayMedicationDoses } from "./TodayMedicationDoses"

type Props = Omit<
  ComponentProps<typeof MedicationList>,
  "filters" | "onReset" | "grouping" | "onGroupingChange"
> & {
  logs: MedicationLog[]
  doses: ScheduledDose[]
  onRecord: (dose: ScheduledDose) => void
  loading: boolean
  error: string | null
}

export function MedicationBrowser({
  logs,
  doses,
  onRecord,
  loading,
  error,
  ...listProps
}: Props) {
  const [tab, setTab] = useState<"list" | "logs">("list")
  const [mode, setMode] = useState<"list" | "calendar">("list")
  const [position, setPosition] = useState<MedicationCalendarPosition | null>(
    null
  )
  const [calendarSearch, setCalendarSearch] = useState("")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [listFilters, setListFilters] = useState(emptyListFilters)
  const [logFilters, setLogFilters] = useState(emptyLogFilters)
  const [grouping, setGrouping] = useState<MedicationGrouping>("status")
  const id = useId()
  const calendar = tab === "list" && mode === "calendar"
  const filters = tab === "list" ? listFilters : logFilters
  const filterCount = Object.entries(filters).filter(
    ([key, value]) => key !== "search" && value !== "" && value !== "all"
  ).length
  const filterAction = filtersOpen ? "Đóng bộ lọc thuốc" : "Mở bộ lọc thuốc"
  const reset = () =>
    tab === "list"
      ? setListFilters(emptyListFilters)
      : setLogFilters(emptyLogFilters)
  const searchLabel = calendar
    ? "Tìm kiếm lịch uống thuốc"
    : tab === "list"
      ? "Tìm kiếm thuốc"
      : "Tìm kiếm lịch sử uống thuốc"
  return (
    <div className="space-y-4">
      <TabNavigation
        items={{ list: "Danh sách thuốc", logs: "Lịch sử uống thuốc" }}
        value={tab}
        onValueChange={setTab}
        label="Quản lý thuốc"
        idPrefix={id}
        className="medication-browser-tabs w-fit"
      />
      <div
        role="tabpanel"
        id={`${id}-panel-${tab}`}
        aria-labelledby={`${id}-tab-${tab}`}
        className="space-y-4"
      >
        {tab === "list" && !calendar && !error && !loading && (
          <TodayMedicationDoses
            doses={doses}
            now={listProps.now}
            onRecord={onRecord}
          />
        )}
        <div className="flex flex-wrap items-center gap-2 in-[.medications-page]:rounded-xl in-[.medications-page]:border in-[.medications-page]:bg-card in-[.medications-page]:p-3">
          {tab === "list" && (
            <div
              role="group"
              aria-label="Chế độ hiển thị thuốc"
              className="inline-flex gap-1 rounded-full border bg-muted/40 p-1 in-[.medications-page]:rounded-lg"
            >
              <IconButton
                type="button"
                aria-pressed={mode === "list"}
                variant={mode === "list" ? "default" : "ghost"}
                onClick={() => setMode("list")}
                icon={ListViewIcon}
                label="Xem danh sách thuốc"
              />
              <IconButton
                type="button"
                aria-pressed={mode === "calendar"}
                variant={mode === "calendar" ? "default" : "ghost"}
                onClick={() => setMode("calendar")}
                icon={Calendar03Icon}
                label="Xem lịch uống thuốc"
              />
            </div>
          )}
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder="Tìm theo tên thuốc..."
            className="max-w-xl min-w-24 flex-1"
            value={calendar ? calendarSearch : filters.search}
            onChange={(e) => {
              const search = e.target.value
              if (calendar) setCalendarSearch(search)
              else if (tab === "list")
                setListFilters({ ...listFilters, search })
              else setLogFilters({ ...logFilters, search })
            }}
          />
          {!calendar && (
            <div className="relative shrink-0">
              <IconButton
                variant={filterCount ? "primary-outline" : "outline"}
                aria-expanded={filtersOpen}
                aria-controls={`${id}-filters`}
                onClick={() => setFiltersOpen(!filtersOpen)}
                icon={FilterHorizontalIcon}
                label={
                  filterCount
                    ? `${filterAction} (${filterCount} bộ lọc đang áp dụng)`
                    : filterAction
                }
              />
              {filterCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 flex size-4 items-center justify-center rounded-full bg-brand-ink text-[10px] font-medium text-card tabular-nums"
                >
                  {filterCount}
                </span>
              )}
            </div>
          )}
        </div>
        {filtersOpen && !calendar && (
          <MedicationBrowserFilters
            id={`${id}-filters`}
            tab={tab}
            listFilters={listFilters}
            logFilters={logFilters}
            onListChange={setListFilters}
            onLogChange={setLogFilters}
            medications={listProps.medications}
            onReset={reset}
          />
        )}
        {error ? (
          <LoadError message={error} retry={() => void listProps.onChanged()} />
        ) : loading ? (
          <SkeletonList
            className="grid gap-4 lg:grid-cols-2"
            itemClassName="h-64 rounded-2xl"
          />
        ) : tab === "logs" ? (
          <MedicationLogView logs={logs} filters={logFilters} onReset={reset} />
        ) : calendar ? (
          <MedicationCalendarLoader
            medications={listProps.medications}
            logs={logs}
            doses={doses}
            now={listProps.now}
            search={calendarSearch}
            position={position}
            onPositionChange={setPosition}
            onRecord={onRecord}
          />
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
