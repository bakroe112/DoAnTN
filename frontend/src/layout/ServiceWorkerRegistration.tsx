"use client"

import { useEffect } from "react"
import { registerServiceWorker } from "@/lib/pwa/service-worker"

export function ServiceWorkerRegistration() {
  useEffect(() => {
    void registerServiceWorker().catch((error) => {
      console.warn("Không thể đăng ký service worker.", error)
    })
  }, [])

  return null
}
