import { Calendar03Icon, ListViewIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"

export function TodoViewMode({
  value,
  disabled,
  onChange,
}: {
  value: "list" | "calendar"
  disabled: boolean
  onChange: (value: "list" | "calendar") => void
}) {
  return (
    <div
      role="group"
      aria-label="Chế độ hiển thị công việc"
      className="inline-flex gap-1 rounded-full border bg-muted/40 p-1"
    >
      {(["list", "calendar"] as const).map((mode) => (
        <IconButton
          key={mode}
          type="button"
          disabled={disabled}
          aria-pressed={value === mode}
          variant={value === mode ? "default" : "ghost"}
          onClick={() => onChange(mode)}
          icon={mode === "list" ? ListViewIcon : Calendar03Icon}
          label={mode === "list" ? "Xem danh sách công việc" : "Xem lịch công việc"}
        />
      ))}
    </div>
  )
}
