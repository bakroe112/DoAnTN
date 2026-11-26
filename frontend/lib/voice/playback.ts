import { UserFacingError } from "@/lib/utils/error-message"

export function playVoiceReply(blob: Blob, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)

    function cleanup() {
      signal.removeEventListener("abort", abort)
      audio.onended = null
      audio.onerror = null
      audio.pause()
      URL.revokeObjectURL(url)
    }

    function abort() {
      cleanup()
      reject(signal.reason)
    }

    function fail() {
      cleanup()
      reject(new UserFacingError("Không thể phát câu trả lời bằng giọng nói."))
    }

    audio.onended = () => {
      cleanup()
      resolve()
    }
    audio.onerror = fail
    signal.addEventListener("abort", abort, { once: true })
    void audio.play().catch(fail)
  })
}
