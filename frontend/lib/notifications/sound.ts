let audioContext: AudioContext | null = null
let lastPingAt = -Infinity

export async function enableNotificationSound(): Promise<boolean> {
  if (typeof window === "undefined" || !window.AudioContext) return false
  try {
    if (!audioContext || audioContext.state === "closed") {
      audioContext = new window.AudioContext()
      lastPingAt = -Infinity
    }
    if (audioContext.state !== "running") await audioContext.resume()
    return audioContext.state === "running"
  } catch {
    return false
  }
}

export function playNotificationSound(): boolean {
  if (!audioContext || audioContext.state !== "running") return false
  const context = audioContext
  const start = context.currentTime
  //  Combine reminders arriving together into one gentle ping.
  if (start - lastPingAt < 0.75) return true
  try {
    for (const [frequency, volume] of [
      [1046.5, 0.12],
      [2093, 0.025],
    ]) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = "sine"
      oscillator.frequency.setValueAtTime(frequency, start)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume, start + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
      oscillator.start(start)
      oscillator.stop(start + 0.65)
    }
    lastPingAt = start
    return true
  } catch {
    return false
  }
}

export async function previewNotificationSound() {
  if (await enableNotificationSound()) playNotificationSound()
}
