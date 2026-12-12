"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"

const LINE_COUNT = 7

function drawWaves(context: CanvasRenderingContext2D, width: number, height: number) {
  const amplitude = Math.min(width * 0.085, height * 0.14, 42)
  const steps = Math.ceil(width / 12)

  context.clearRect(0, 0, width, height)
  context.lineWidth = 1.15

  for (let line = 0; line < LINE_COUNT; line++) {
    const depth = line / (LINE_COUNT - 1)
    const baseline = height * (0.24 + depth * 0.69)
    context.globalAlpha = 0.06 + depth * 0.26
    context.beginPath()

    for (let step = 0; step <= steps; step++) {
      const progress = step / steps
      const crest = Math.sin(progress * Math.PI * 2.5 + depth * 0.85)
      const ripple = Math.sin(progress * Math.PI * 4 + depth * 1.2)
      const y = baseline + (crest + ripple * 0.22) * amplitude
      const x = progress * width

      if (step === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.stroke()
  }
}

export function PageWaves() {
  const isPublicHome = usePathname() === "/"
  const ref = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const resize = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (!width || !height) return

      const pixelRatio = Math.min(window.devicePixelRatio, 1.5)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      context.strokeStyle = getComputedStyle(canvas).color
      drawWaves(context, width, height)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [isPublicHome, resolvedTheme])

  if (isPublicHome) return null

  return (
    <div className="page-waves" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
