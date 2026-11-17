"use client"

import { useEffect, useRef, useState } from "react"
import { openCameraStream } from "@/lib/cameras/webrtc"

export function useCameraStream(id: string, revision: string, active: boolean) {
  const video = useRef<HTMLVideoElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ live: false, message: "Đang kết nối..." })
  useEffect(() => {
    if (!active || !video.current) return
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let timeout: ReturnType<typeof setTimeout> | undefined
    let controller = new AbortController()
    let failures = 0
    const retry = (message = "Mất kết nối. Đang kết nối lại...") => {
      if (disposed || timer) return
      clearTimeout(timeout)
      controller.abort()
      setState({ live: false, message })
      timer = setTimeout(() => {
        timer = undefined
        void connect()
      }, Math.min(15000, 1000 * 2 ** Math.min(failures++, 4)))
    }
    const connect = async () => {
      controller = new AbortController()
      setState({ live: false, message: "Đang kết nối..." })
      timeout = setTimeout(() => retry(), 25000)
      try {
        await openCameraStream(id, video.current!, controller.signal, () => {
          clearTimeout(timeout)
          failures = 0
          if (!disposed) setState({ live: true, message: "Trực tiếp" })
        }, retry)
      } catch (error) {
        if (!disposed && !controller.signal.aborted)
          retry(error instanceof Error ? error.message : "Không thể phát camera")
      }
    }
    void connect()
    return () => {
      disposed = true
      clearTimeout(timer)
      clearTimeout(timeout)
      controller.abort()
    }
  }, [id, revision, active, attempt])
  return { video, ...state, live: active && state.live, retry: () => setAttempt((value) => value + 1) }
}
