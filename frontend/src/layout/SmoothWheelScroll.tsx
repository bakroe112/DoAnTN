"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { findScrollTarget, type ScrollAxis } from "./wheel-scroll-target"

//  Double the reference speed by halving its 4-second duration.
const SCROLL_DURATION_MS = 2000
const EASING_POWER = 10
const EASING_RANGE = 1 - 2 ** -EASING_POWER

type ScrollAnimation = {
  element: HTMLElement
  axis: ScrollAxis
  startOffset: number
  lastOffset: number
  destination: number
  startTime: number
}

export function SmoothWheelScroll() {
  const isPublicHome = usePathname() === "/"

  useEffect(() => {
    if (isPublicHome) return
    const listeners = new AbortController()
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let animation: ScrollAnimation | undefined
    let frame: number | undefined

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      animation = undefined
    }

    function animate(time: number) {
      frame = undefined
      if (!animation) return

      const { element, axis, startOffset, destination, lastOffset, startTime } =
        animation
      if (
        !element.isConnected ||
        element[axis] !== lastOffset ||
        element.hasAttribute("data-base-ui-scroll-locked")
      ) {
        stop()
        return
      }

      const fraction = Math.min(
        1,
        Math.max(0, (time - startTime) / SCROLL_DURATION_MS)
      )
      const progress = (1 - 2 ** (-EASING_POWER * fraction)) / EASING_RANGE
      const remaining = (destination - startOffset) * (1 - progress)
      const done = Math.abs(remaining) < 0.5
      const offset = done ? destination : destination - remaining
      element.scrollTo({
        [axis === "scrollLeft" ? "left" : "top"]: offset,
        behavior: "instant",
      })
      if (done) {
        stop()
        return
      }

      animation.lastOffset = element[axis]
      frame = requestAnimationFrame(animate)
    }

    function onWheel(event: WheelEvent) {
      const mode = event.deltaMode
      const horizontal = event.deltaX !== 0 || event.shiftKey
      const delta = horizontal ? event.deltaX || event.deltaY : event.deltaY

      //  Keep browser zoom, diagonal gestures and already handled events native.
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.deltaX !== 0 && event.deltaY !== 0) ||
        !delta
      ) {
        stop()
        return
      }

      const axis = horizontal ? "scrollLeft" : "scrollTop"
      const target = findScrollTarget(event, axis, delta)
      if (!target) {
        stop()
        return
      }

      const { element, size, min, max, style } = target
      const offset = element[axis]
      let distance = delta
      if (mode === WheelEvent.DOM_DELTA_LINE) {
        distance *=
          Number.parseFloat(style.lineHeight) ||
          Number.parseFloat(style.fontSize) * 1.2
      } else if (mode === WheelEvent.DOM_DELTA_PAGE) {
        distance *= size
      }

      const current =
        animation?.element === element &&
        animation.axis === axis &&
        animation.lastOffset === offset
          ? animation
          : undefined
      //  Reverse immediately when the user changes direction during an animation.
      const start =
        current && (current.destination - offset) * distance >= 0
          ? current.destination
          : offset
      const destination = Math.min(max, Math.max(min, start + distance))
      event.preventDefault()
      animation = {
        element,
        axis,
        startOffset: offset,
        lastOffset: offset,
        destination,
        startTime: performance.now(),
      }
      frame ??= requestAnimationFrame(animate)
    }

    function updateMotion() {
      if (motion.matches) {
        window.removeEventListener("wheel", onWheel)
        stop()
      } else {
        window.addEventListener("wheel", onWheel, {
          passive: false,
          signal: listeners.signal,
        })
      }
    }

    const options = { capture: true, signal: listeners.signal }
    window.addEventListener("pointerdown", stop, options)
    window.addEventListener("keydown", stop, options)
    window.addEventListener("popstate", stop, options)
    window.addEventListener("pagehide", stop, options)
    motion.addEventListener("change", updateMotion, {
      signal: listeners.signal,
    })
    updateMotion()

    return () => {
      listeners.abort()
      stop()
    }
  }, [isPublicHome])

  return null
}
