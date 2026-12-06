"use client"

import { useEffect, useRef } from "react"
import { useTheme } from "next-themes"

const LINE_COUNT = 11
const CYCLE_MS = 16_000

function drawWaves(context: CanvasRenderingContext2D, width: number, height: number, time: number) {
  const phase = ((time % CYCLE_MS) / CYCLE_MS) * Math.PI * 2
  const amplitude = Math.min(width * 0.085, height * 0.14, 42)
  const steps = Math.ceil(width / 8)

  context.clearRect(0, 0, width, height)
  context.lineWidth = 1.15

  for (let line = 0; line < LINE_COUNT; line++) {
    const depth = line / (LINE_COUNT - 1)
    const baseline = height * (0.24 + depth * 0.69)
    context.globalAlpha = 0.16 + depth * 0.17
    context.beginPath()

    for (let step = 0; step <= steps; step++) {
      const progress = step / steps
      const crest = Math.sin(progress * Math.PI * 2.5 - phase + depth * 0.85)
      const ripple = Math.sin(progress * Math.PI * 4 + phase * 2 + depth * 1.2)
      const y = baseline + (crest + ripple * 0.22) * amplitude
      const x = progress * width

      if (step === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.stroke()
  }
}

export function PageWaves() {
  const ref = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let width = 0
    let height = 0
    let frame = 0
    let lastPaint = -Infinity

    const paint = (time: number) => {
      if (width && height) drawWaves(context, width, height, time)
    }

    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return

      const pixelRatio = Math.min(window.devicePixelRatio, 1.5)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      context.strokeStyle = getComputedStyle(canvas).color
      paint(motion.matches ? 0 : performance.now())
    }

    const animate = (time: number) => {
      if (time - lastPaint >= 32) {
        paint(time)
        lastPaint = time
      }
      frame = requestAnimationFrame(animate)
    }

    const syncMotion = () => {
      cancelAnimationFrame(frame)
      if (motion.matches) paint(0)
      else frame = requestAnimationFrame(animate)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    motion.addEventListener("change", syncMotion)
    resize()
    syncMotion()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener("change", syncMotion)
    }
  }, [resolvedTheme])

  return <canvas ref={ref} className="page-waves" aria-hidden="true" />
}
