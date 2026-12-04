import { Calendar03Icon, ListViewIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"

export function MedicationViewToggle({
  mode,
  onModeChange,
}: {
  mode: "list" | "calendar"
  onModeChange: (mode: "list" | "calendar") => void
}) {
  return (
    <div
      role="group"
      aria-label="Chế độ hiển thị thuốc"
      className="inline-flex gap-1 rounded-full border bg-muted/40 p-1 in-[.medications-page]:rounded-lg"
    >
      <IconButton
        type="button"
        aria-pressed={mode === "list"}
        variant={mode === "list" ? "default" : "ghost"}
        onClick={() => onModeChange("list")}
        icon={ListViewIcon}
        label="Xem danh sách thuốc"
      />
      <IconButton
        type="button"
        aria-pressed={mode === "calendar"}
        variant={mode === "calendar" ? "default" : "ghost"}
        onClick={() => onModeChange("calendar")}
        icon={Calendar03Icon}
        label="Xem lịch uống thuốc"
      />
    </div>
  )
}
