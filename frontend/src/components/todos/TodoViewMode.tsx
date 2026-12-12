import { Calendar03Icon, ListViewIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/src/components/ui/button"

export function TodoViewMode({
  value,
  disabled = false,
  onChange,
  label = "Chế độ hiển thị công việc",
}: {
  value: "list" | "calendar"
  disabled?: boolean
  onChange: (value: "list" | "calendar") => void
  label?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid grid-cols-2 gap-1 rounded-card border bg-card p-1 sm:inline-grid"
    >
      {(["list", "calendar"] as const).map((mode) => (
        <Button
          key={mode}
          type="button"
          disabled={disabled}
          aria-pressed={value === mode}
          variant="ghost"
          className="min-h-10 text-muted-foreground aria-pressed:bg-brand-soft aria-pressed:text-brand-ink"
          onClick={() => onChange(mode)}
        >
          <HugeiconsIcon
            icon={mode === "list" ? ListViewIcon : Calendar03Icon}
            aria-hidden="true"
          />
          {mode === "list" ? "Danh sách" : "Lịch"}
        </Button>
      ))}
    </div>
  )
}
