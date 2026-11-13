"use client"

import { useEffect, useState } from "react"

export function useDashboardClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      setNow(Date.now())
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    const resume = () => setNow(Date.now())
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
    window.addEventListener("focus", resume)
    document.addEventListener("visibilitychange", resume)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("focus", resume)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [])
  return now
}
