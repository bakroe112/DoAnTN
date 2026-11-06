export const OPEN_NOTIFICATION_PANEL = "eldercare:open-notification-panel"

export function openNotificationPanel() {
  window.dispatchEvent(new Event(OPEN_NOTIFICATION_PANEL))
}
