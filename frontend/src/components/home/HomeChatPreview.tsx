"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import styles from "./home-chat-preview.module.css"

export function HomeChatPreview() {
  const preview = useRef<HTMLElement>(null)

  useEffect(() => {
    const figure = preview.current
    if (!figure || !("IntersectionObserver" in window)) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        figure.dataset.playing = ""
        observer.disconnect()
      },
      { rootMargin: "0px 0px -20% 0px" }
    )
    observer.observe(figure)
    return () => observer.disconnect()
  }, [])

  return (
    <figure ref={preview} className={styles.preview}>
      <figcaption className={styles.caption}>Chatbot</figcaption>
      <div className={styles.question}>
        <p className={styles.speaker}>Bạn</p>
        <p>Lần uống thuốc sáng nay đã được ghi nhận chưa?</p>
      </div>
      <div className={styles.orbScene} aria-hidden="true">
        <div className={styles.orb}>
          <div className={styles.ring} />
          <div className={styles.core}>
            <Image
              src="/images/avatar/AI_avatar.png"
              alt=""
              width={56}
              height={56}
              unoptimized
              className={styles.avatar}
            />
          </div>
        </div>
      </div>
      <div className={styles.reply}>
        <p className={styles.speaker}>Unity</p>
        <p>Theo nhật ký của nhóm, lần uống buổi sáng đã được ghi nhận.</p>
        <p className={styles.source}>
          <HugeiconsIcon icon={CheckmarkCircle02Icon} aria-hidden="true" />
          Nhật ký uống thuốc
        </p>
      </div>
    </figure>
  )
}
