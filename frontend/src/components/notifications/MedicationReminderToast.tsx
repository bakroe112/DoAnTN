import type { ReminderGroup } from "@/lib/notifications/reminders"
import { NotificationToast } from "./NotificationToast"

export function MedicationReminderToast({ group }: { group: ReminderGroup }) {
  return (
    <NotificationToast
      title="Đến giờ uống thuốc"
      subtitle={`${group.elderlyName} - ${group.time}`}
      description={group.doses
        .map((dose) => `${dose.medication_name} (${dose.dosage})`)
        .join(", ")}
      href={group.url}
      actionLabel="Xem lịch uống"
      dismissLabel={`Đóng nhắc uống thuốc cho ${group.elderlyName} lúc ${group.time}`}
    />
  )
}
