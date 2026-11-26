"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { useMicVAD } from "@ricky0123/vad-react"
import { transcribeSpeech, synthesizeSpeech } from "@/lib/voice/api"
import { isAudioTooQuiet } from "@/lib/voice/audio"
import { playVoiceReply } from "@/lib/voice/playback"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"

export type VoiceState =
  | "idle"
  | "listening"
  | "user-speaking"
  | "transcribing"
  | "thinking"
  | "ai-speaking"
  | "error"

interface UseVoicePipelineOptions {
  onTranscriptReady: (
    transcript: string,
    signal: AbortSignal
  ) => Promise<string>
  onError?: (message: string) => void
}

type VoiceSession = { controller: AbortController; processing: boolean }

export function useVoicePipeline(options: UseVoicePipelineOptions) {
  const [state, setState] = useState<VoiceState>("idle")
  const [audioLevel, setAudioLevel] = useState(0)
  const [currentTranscript, setCurrentTranscript] = useState("")
  const session = useRef<VoiceSession | null>(null)
  const microphone = useRef<MediaStream | null>(null)
  const handlers = useRef(options)
  const pause = useRef<() => Promise<void>>(async () => {})

  useLayoutEffect(() => {
    handlers.current = options
  }, [options])

  function stopSession() {
    const active = session.current
    if (!active) return
    session.current = null
    active.controller.abort()
    microphone.current?.getTracks().forEach((track) => track.stop())
    microphone.current = null
    void pause.current().catch(() => undefined)
  }

  function fail(cause: unknown, fallback = "Không thể xử lý giọng nói. Vui lòng thử lại.") {
    stopSession()
    setState("error")
    setAudioLevel(0)
    setCurrentTranscript("")
    handlers.current.onError?.(errorMessage(cause, fallback))
  }

  async function getMicrophone() {
    const active = session.current
    if (!active) throw new DOMException("Voice stopped", "AbortError")
    const stream = await openMicrophone()
    if (active.controller.signal.aborted) {
      stream.getTracks().forEach((track) => track.stop())
      throw active.controller.signal.reason
    }
    microphone.current = stream
    return stream
  }

  const vad = useMicVAD({
    startOnLoad: false,
    model: "v5",
    baseAssetPath: "/vad/",
    onnxWASMBasePath: "/vad/",
    positiveSpeechThreshold: 0.3,
    negativeSpeechThreshold: 0.25,
    redemptionMs: 1400,
    preSpeechPadMs: 800,
    minSpeechMs: 100,
    submitUserSpeechOnPause: false,
    getStream: getMicrophone,
    resumeStream: getMicrophone,
    onSpeechStart: () => {
      if (!session.current || session.current.processing) return
      setState("user-speaking")
      setCurrentTranscript("")
    },
    onVADMisfire: () => {
      if (session.current && !session.current.processing) setState("listening")
    },
    onSpeechEnd: async (audio) => {
      const active = session.current
      if (!active || active.processing) return
      if (isAudioTooQuiet(audio)) {
        setState("listening")
        return
      }

      active.processing = true
      const { signal } = active.controller
      try {
        setState("transcribing")
        const transcript = await transcribeSpeech(audio, signal)
        signal.throwIfAborted()
        if (transcript.length < 2) {
          setState("listening")
          return
        }
        setCurrentTranscript(transcript)
        await vad.pause()
        signal.throwIfAborted()
        setState("thinking")
        const answer = await handlers.current.onTranscriptReady(
          transcript,
          signal
        )
        signal.throwIfAborted()
        setState("ai-speaking")
        const audioBlob = await synthesizeSpeech(answer, signal)
        await playVoiceReply(audioBlob, signal)
        signal.throwIfAborted()
        setCurrentTranscript("")
        setState("listening")
        await vad.start()
      } catch (cause) {
        if (!signal.aborted) fail(cause)
      } finally {
        active.processing = false
      }
    },
    onFrameProcessed: (probs) => {
      if (session.current && !session.current.processing)
        setAudioLevel(probs.isSpeech)
    },
  })

  useLayoutEffect(() => {
    pause.current = vad.pause
  }, [vad.pause])

  useLayoutEffect(() => stopSession, [])

  function toggleVoice() {
    if (session.current) {
      stopSession()
      setState("idle")
      setAudioLevel(0)
      setCurrentTranscript("")
      return
    }
    if (vad.loading || vad.errored) return
    const active = { controller: new AbortController(), processing: false }
    session.current = active
    setState("listening")
    void vad.start().catch((cause) => {
      if (!active.controller.signal.aborted)
        fail(cause, "Không thể mở micro. Vui lòng kiểm tra thiết bị và thử lại.")
    })
  }

  return {
    state,
    audioLevel,
    currentTranscript,
    toggleVoice,
    isActive: state !== "idle" && state !== "error",
    canToggle: !vad.loading && !vad.errored,
    unavailable: Boolean(vad.errored),
  }
}

async function openMicrophone(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new UserFacingError("Trình duyệt hiện không thể truy cập micro.")
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
  } catch (cause) {
    if (cause instanceof DOMException) {
      if (cause.name === "NotAllowedError" || cause.name === "SecurityError")
        throw new UserFacingError("Micro chưa được cấp quyền. Vui lòng cho phép truy cập micro rồi thử lại.")
      if (cause.name === "NotFoundError")
        throw new UserFacingError("Không tìm thấy micro. Vui lòng kết nối thiết bị ghi âm.")
      if (cause.name === "NotReadableError")
        throw new UserFacingError("Không thể sử dụng micro. Vui lòng kiểm tra thiết bị ghi âm.")
    }
    throw new UserFacingError("Không thể mở micro. Vui lòng thử lại.")
  }
}
