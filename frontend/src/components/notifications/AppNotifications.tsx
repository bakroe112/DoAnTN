import { CameraDetectionNotifications } from "./CameraDetectionNotifications"
import { MedicationReminders } from "./MedicationReminders"
import { ErrorToasts } from "./error-toasts"

export function AppNotifications() {
  return (
    <aside
      aria-label="Thông báo"
      className="pointer-events-none fixed top-2 right-2 z-40 w-[calc(100%-1rem)] max-w-[25rem] sm:top-4 sm:right-4 print:hidden"
    >
      <div className="max-h-[calc(100dvh-1rem)] space-y-3 overflow-y-auto overscroll-contain p-2 sm:max-h-[calc(100dvh-2rem)]">
        <CameraDetectionNotifications />
        <ErrorToasts />
        <div aria-live="polite" className="space-y-3">
          <MedicationReminders />
        </div>
      </div>
    </aside>
  )
}
