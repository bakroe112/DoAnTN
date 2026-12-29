"use client"

import { useEffect, useRef, useState } from "react"
import { openCameraFrames } from "@/lib/cameras/https-frames"
import { openCameraStream } from "@/lib/cameras/webrtc"
import { errorMessage } from "@/lib/utils/error-message"

const connecting = { mode: null, failed: false, message: "Đang kết nối..." } as const
const videoLive = { mode: "video", failed: false, message: "Trực tiếp" } as const
const framesLive = { mode: "frames", failed: false, message: "Hình ảnh cập nhật" } as const

export function useCameraStream(id: string, revision: string, active: boolean, framesOnly: boolean) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ mode: "video" | "frames" | null; failed: boolean; message: string }>(connecting)
  useEffect(() => {
    const videoElement = video.current
    const canvasElement = canvas.current
    if (!active || !videoElement || !canvasElement) return

    const webrtc = new AbortController()
    const frames = new AbortController()
    setState(connecting)
    const startFrames = () => {
      setState({ mode: null, failed: false, message: "Đang tải hình ảnh camera..." })
      openCameraFrames(id, canvasElement, frames.signal, () => setState(framesLive), (error) => {
        setState({ mode: null, failed: true, message: errorMessage(error, "Không thể tải hình ảnh camera. Đang thử lại...") })
      })
    }
    if (framesOnly) {
      startFrames()
      return () => frames.abort()
    }
    const fallback = () => {
      if (webrtc.signal.aborted) return
      clearTimeout(deadline)
      webrtc.abort()
      startFrames()
    }
    const deadline = setTimeout(fallback, 15000)
    void openCameraStream(id, videoElement, webrtc.signal, () => {
      if (webrtc.signal.aborted) return
      clearTimeout(deadline)
      setState(videoLive)
    }, fallback).catch(fallback)
    return () => {
      clearTimeout(deadline)
      webrtc.abort()
      frames.abort()
    }
  }, [id, revision, active, framesOnly, attempt])

  return { video, canvas, ...state, live: active && state.mode !== null,
    retry: () => setAttempt((value) => value + 1) }
}
