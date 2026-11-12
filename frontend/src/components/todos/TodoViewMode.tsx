import { Button } from "@/src/components/ui/button"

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
        <Button
          key={mode}
          type="button"
          size="sm"
          disabled={disabled}
          aria-pressed={value === mode}
          variant={value === mode ? "default" : "ghost"}
          onClick={() => onChange(mode)}
        >
          {mode === "list" ? "Danh sách" : "Lịch"}
        </Button>
      ))}
    </div>
  )
}
