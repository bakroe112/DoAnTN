import {
  errorMessage,
  SESSION_EXPIRED_MESSAGE,
  UserFacingError,
} from "../utils/error-message"
import { float32ToWavBlob } from "./audio"

export async function transcribeSpeech(
  audio: Float32Array,
  signal?: AbortSignal
): Promise<string> {
  const fallback = "Không thể nhận dạng giọng nói. Vui lòng thử lại."
  try {
    const formData = new FormData()
    formData.append("file", float32ToWavBlob(audio), "speech.wav")
    const response = await fetch("/api/voice/stt", {
      method: "POST",
      body: formData,
      signal,
    })
    if (response.status === 401)
      throw new UserFacingError(SESSION_EXPIRED_MESSAGE)
    if (response.status === 413)
      throw new UserFacingError(
        "Đoạn ghi âm quá dài. Vui lòng thử lại với đoạn ngắn hơn."
      )
    if (response.status === 400)
      throw new UserFacingError(
        "Không nhận được bản ghi âm hợp lệ. Vui lòng nói lại."
      )
    if (!response.ok) throw new UserFacingError(fallback)

    const data = await response.json()
    if (typeof data?.text !== "string") throw new UserFacingError(fallback)
    return data.text.trim()
  } catch (cause) {
    signal?.throwIfAborted()
    throw new UserFacingError(errorMessage(cause, fallback))
  }
}

export async function synthesizeSpeech(
  text: string,
  signal?: AbortSignal
): Promise<Blob> {
  const fallback = "Không thể tạo âm thanh cho câu trả lời. Vui lòng thử lại."
  try {
    const response = await fetch("/api/voice/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal,
    })
    if (response.status === 401)
      throw new UserFacingError(SESSION_EXPIRED_MESSAGE)
    if (!response.ok) throw new UserFacingError(fallback)
    return await response.blob()
  } catch (cause) {
    signal?.throwIfAborted()
    throw new UserFacingError(errorMessage(cause, fallback))
  }
}
