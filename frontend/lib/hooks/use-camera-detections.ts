"use client"

import { useEffect, useState } from "react"
import { getCameraDetections } from "@/lib/services/cameras"
import { errorMessage } from "@/lib/utils/error-message"
import type { CameraDetections } from "@/lib/types/camera"

export function useCameraDetections(id: string, revision: string, active: boolean) {
  const key = `${id}:${revision}`
  const [snapshot, setSnapshot] = useState<{
    key: string; data: CameraDetections | null; error: string | null; receivedAt: number
  } | null>(null)
  const [clock, setClock] = useState(0)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let pending = false
    const poll = async () => {
      if (controller.signal.aborted || pending) return
      if (document.visibilityState === "hidden") return
      pending = true
      let delay = 500
      try {
        const data = await getCameraDetections(id, AbortSignal.any([
          controller.signal, AbortSignal.timeout(5000),
        ]))
        if (!controller.signal.aborted) {
          setSnapshot({ key, data, error: null, receivedAt: Date.now() })
          setClock(Date.now())
        }
      } catch (cause) {
        delay = 3000
        if (!controller.signal.aborted) setSnapshot({ key, data: null, receivedAt: Date.now(),
          error: errorMessage(cause, "Không thể tải dữ liệu nhận diện.") })
      } finally {
        pending = false
        if (!controller.signal.aborted) timer = setTimeout(() => void poll(), delay)
      }
    }
    const resume = () => {
      if (document.visibilityState !== "hidden") {
        clearTimeout(timer)
        void poll()
      }
    }
    const clockTimer = setInterval(() => setClock(Date.now()), 500)
    document.addEventListener("visibilitychange", resume)
    void poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
      clearInterval(clockTimer)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [id, revision, active, key])
  const current = active && snapshot?.key === key ? snapshot : null
  const data = current?.data ?? null
  const age = data?.age_seconds == null ? null
    : data.age_seconds + Math.max(0, clock - current!.receivedAt) / 1000
  return { data, age, error: current?.error ?? null,
    fresh: data?.pipeline_version === 2 && data.status === "running" && age !== null && age <= 2 }
}
