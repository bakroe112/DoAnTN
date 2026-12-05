import { FilterHorizontalIcon } from "@hugeicons/core-free-icons"
import type { TodoFilter } from "@/lib/types/todo"
import { todoFilters } from "@/lib/types/todo"
import { Button } from "@/src/components/ui/button"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"

export function TodoToolbar({
  date,
  filter,
  disabled,
  onDate,
  onToday,
  onFilter,
}: {
  date: string
  filter: TodoFilter
  disabled: boolean
  onDate: (date: string) => void
  onToday: () => void
  onFilter: (filter: TodoFilter) => void
}) {
  return (
    <ProfilePanel
      title="Bộ lọc công việc"
      icon={FilterHorizontalIcon}
      heading="h2"
      bodyClassName="space-y-4"
    >
      <div className="flex flex-wrap items-end gap-3">
        <FormField label="Ngày thực hiện" className="w-full sm:w-auto">
          <Input
            type="date"
            value={date}
            min="0001-01-01"
            max="9999-12-31"
            required
            disabled={disabled}
            onChange={(event) => {
              if (event.target.value) onDate(event.target.value)
            }}
          />
        </FormField>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={onToday}
        >
          Hôm nay
        </Button>
        <span className="pb-2 text-xs text-muted-foreground">
          Múi giờ UTC+7
        </span>
      </div>
      <div
        role="group"
        aria-label="Lọc công việc"
        className="flex flex-wrap gap-2"
      >
        {(Object.keys(todoFilters) as TodoFilter[]).map((key) => (
          <Button
            key={key}
            type="button"
            aria-pressed={filter === key}
            disabled={disabled}
            variant={filter === key ? "default" : "outline"}
            onClick={() => onFilter(key)}
          >
            {todoFilters[key]}
          </Button>
        ))}
      </div>
      {filter === "overdue" && (
        <p className="text-sm text-muted-foreground">
          Công việc đã quá hạn hoặc được đánh dấu trễ hạn.
        </p>
      )}
    </ProfilePanel>
  )
}
