//  Date and time utility functions for medication management

export const dateUtils = {
  //  Format ISO date string to Vietnamese locale
  formatDate: (isoString: string): string => {
    const date = new Date(isoString)
    return date.toLocaleDateString("vi-VN", {
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
  },

  //  Format ISO date string to time only
  formatTime: (isoString: string): string => {
    const date = new Date(isoString)
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    })
  },

  //  Format ISO date string to full date and time
  formatDateTime: (isoString: string): string => {
    return `${dateUtils.formatDate(isoString)} • ${dateUtils.formatTime(isoString)}`
  },

  //  Get current time in HH:mm format
  getCurrentTime: (): string => {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
  },

  //  Check if a time (HH:mm) has passed today
  hasTimePassed: (time: string): boolean => {
    const [hours, minutes] = time.split(":").map(Number)
    const now = new Date()
    const timeToCheck = new Date()
    timeToCheck.setHours(hours, minutes, 0, 0)
    return now > timeToCheck
  },

  //  Get day of week in English from Vietnamese
  getDayOfWeek: (date: Date = new Date()): string => {
    const days = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ]
    return days[date.getDay()]
  },

  //  Check if today matches any of the schedule days
  isScheduledToday: (scheduleDays: string[]): boolean => {
    const today = dateUtils.getDayOfWeek()
    return scheduleDays.includes(today)
  },
}
