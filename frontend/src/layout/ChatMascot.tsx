"use client"

import Link from "next/link"
import { useRef, useState, type CSSProperties, type PointerEvent } from "react"
import styles from "./chat-mascot.module.css"

type Position = { x: number; y: number }
type Drag = {
  pointerId: number
  start: Position
  origin: Position
  moved: boolean
}

const CHAT_HREF = "/chat"
const DRAG_THRESHOLD = 6

export function ChatMascot({
  hidden,
  aboveSettings,
  transitionTo,
}: {
  hidden: boolean
  aboveSettings: boolean
  transitionTo: (href: string) => boolean
}) {
  const [position, setPosition] = useState<Position | null>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  function startDrag(event: PointerEvent<HTMLAnchorElement>) {
    if (!event.isPrimary || event.button !== 0) return

    const { left, top } = event.currentTarget.getBoundingClientRect()
    drag.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: { x: left, y: top },
      moved: false,
    }
    suppressClick.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLAnchorElement>) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return

    const dx = event.clientX - active.start.x
    const dy = event.clientY - active.start.y
    if (!active.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return

    active.moved = true
    suppressClick.current = true
    setPosition({ x: active.origin.x + dx, y: active.origin.y + dy })
  }

  function clearDrag(event: PointerEvent<HTMLAnchorElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  return (
    <Link
      href={CHAT_HREF}
      aria-label="Mở chatbot"
      title="Mở chatbot"
      hidden={hidden}
      draggable={false}
      className={styles.link}
      data-above-settings={aboveSettings ? "" : undefined}
      data-positioned={position ? "" : undefined}
      style={position ? { "--x": `${position.x}px`, "--y": `${position.y}px` } as CSSProperties : undefined}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={(event) => {
        moveDrag(event)
        clearDrag(event)
      }}
      onPointerCancel={clearDrag}
      onLostPointerCapture={clearDrag}
      onClick={(event) => {
        if (event.detail > 0 && suppressClick.current) event.preventDefault()
        suppressClick.current = false
      }}
      onNavigate={(event) => {
        if (transitionTo(CHAT_HREF)) event.preventDefault()
      }}
    >
      <span className={styles.mascot} aria-hidden="true">
        <span className={styles.echo} />
        <span className={styles.echo} />
        <span className={styles.echo} />
        <span className={styles.echo} />
        <span className={styles.heart} />
      </span>
    </Link>
  )
}
