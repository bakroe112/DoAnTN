"use client"

import { useEffect } from "react"

const WHEEL_GESTURE_GAP_MS = 160
const SNAP_TOLERANCE_PX = 2
const SCROLL_DURATION_MS = 760

export function HomeSectionScroll() {
  useEffect(() => {
    const home = document.getElementById("trang-chu")
    if (!home) return

    const sections = Array.from(
      home.querySelectorAll("main > section, :scope > #bat-dau")
    )
    const pointer = window.matchMedia("(any-pointer: fine)")
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const root = document.documentElement
    const listeners = new AbortController()
    let lastWheelTime = -Infinity
    let wheelDirection = 0
    let frame: number | undefined
    let destination = 0
    let previousSnap = 0

    function stop() {
      if (frame === undefined) return

      cancelAnimationFrame(frame)
      frame = undefined
      delete root.dataset.homeScrolling
    }

    function glideTo(nextSnap: number, fromSnap: number) {
      const start = window.scrollY
      const distance = Math.abs(nextSnap - start)
      destination = nextSnap
      previousSnap = fromSnap

      if (motion.matches || distance < 0.5) {
        stop()
        window.scrollTo({ top: destination, behavior: "instant" })
        return
      }

      if (frame !== undefined) cancelAnimationFrame(frame)
      root.dataset.homeScrolling = ""
      const startTime = performance.now()
      const duration =
        SCROLL_DURATION_MS *
        Math.min(1, Math.sqrt(distance / window.innerHeight))

      function animate(time: number) {
        const progress = Math.min(1, Math.max(0, (time - startTime) / duration))
        const eased = (1 - Math.cos(Math.PI * progress)) / 2
        window.scrollTo({
          top: start + (nextSnap - start) * eased,
          behavior: "instant",
        })

        if (progress === 1) stop()
        else frame = requestAnimationFrame(animate)
      }

      frame = requestAnimationFrame(animate)
    }

    function handleWheel(event: WheelEvent) {
      if (
        !pointer.matches ||
        !event.cancelable ||
        event.defaultPrevented ||
        !event.deltaY ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return
      }

      const now = performance.now()
      const direction = Math.sign(event.deltaY)
      if (frame !== undefined) {
        event.preventDefault()
        lastWheelTime = now
        if (direction !== wheelDirection) {
          wheelDirection = direction
          glideTo(previousSnap, destination)
        }
        return
      }

      if (
        direction === wheelDirection &&
        now - lastWheelTime < WHEEL_GESTURE_GAP_MS
      ) {
        event.preventDefault()
        lastWheelTime = now
        return
      }

      const snapOffsets = sections.map((section) => {
        const margin = Number.parseFloat(
          getComputedStyle(section).scrollMarginTop
        )
        return section.getBoundingClientRect().top - margin
      })
      const currentIndex = snapOffsets.findIndex(
        (offset) => Math.abs(offset) <= SNAP_TOLERANCE_PX
      )
      const nextOffset = snapOffsets[currentIndex + direction]
      if (currentIndex < 0 || nextOffset === undefined) return

      //  Let the user read past the fold inside a taller section.
      const distance = Math.abs(nextOffset)
      if (distance > window.innerHeight + SNAP_TOLERANCE_PX) return

      event.preventDefault()
      lastWheelTime = now
      wheelDirection = direction
      const currentPosition = window.scrollY
      glideTo(
        currentPosition + nextOffset,
        currentPosition + snapOffsets[currentIndex]
      )
    }

    const options = { signal: listeners.signal }
    home.addEventListener("wheel", handleWheel, { ...options, passive: false })
    window.addEventListener("pointerdown", stop, options)
    window.addEventListener("keydown", stop, options)
    window.addEventListener("hashchange", stop, options)
    window.addEventListener("resize", stop, options)
    motion.addEventListener("change", stop, options)

    return () => {
      listeners.abort()
      stop()
    }
  }, [])

  return null
}
