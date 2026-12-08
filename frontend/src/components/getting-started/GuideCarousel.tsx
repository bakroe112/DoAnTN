"use client"

import { useState } from "react"
import { ArrowLeft01Icon, ArrowRight01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { AccountRole } from "@/lib/types/caregiver"
import { Button } from "@/src/components/ui/button"
import { DialogClose } from "@/src/components/ui/dialog"
import { GuideDeck, type GuidePosition } from "./GuideDeck"
import { guideSteps, sharedFeatures } from "./steps"
import styles from "./guide.module.css"

export function GuideCarousel({ role, onFinish }: { role: AccountRole; onFinish: () => void }) {
  const [position, setPosition] = useState<GuidePosition>({
    index: 0,
    previousIndex: null,
    direction: "forward",
  })
  const { index, direction } = position
  const steps = guideSteps[role]
  const step = steps[index]
  const last = index === steps.length - 1

  function goTo(target: number | ((currentIndex: number) => number), direction: GuidePosition["direction"] = "forward") {
    setPosition((current) => {
      const index = typeof target === "number" ? target : target(current.index)
      if (index < 0 || index >= steps.length || index === current.index) return current
      return { index, previousIndex: current.index, direction }
    })
  }

  return (
    <div
      className={styles.carousel}
      data-direction={direction}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault()
          if (event.key === "ArrowLeft") goTo((index) => index - 1, "backward")
          else goTo((index) => index + 1)
        }
      }}
    >
      <div className={styles.stage}>
        <div className={styles.copy} aria-live="polite" aria-atomic="true">
          <div key={step.id} className={styles.enter}>
            <p className="text-xs font-semibold text-brand-ink">Bước {index + 1} / {steps.length}</p>
            <h2 className="mt-2 text-2xl leading-tight font-bold sm:text-3xl">{step.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            {last && (
              <ul className="mt-4 grid gap-2.5">
                {sharedFeatures.map((feature) => (
                  <li key={feature.title} className="flex gap-2.5 text-sm">
                    <HugeiconsIcon icon={feature.icon} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-ink" />
                    <span>
                      <strong className="block">{feature.title}</strong>
                      <span className="text-muted-foreground">{feature.description}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <GuideDeck steps={steps} position={position} onSelect={goTo} />
      </div>
      <div className={styles.footer}>
        <DialogClose render={<Button variant="ghost" className="min-h-10" />}>Bỏ qua</DialogClose>
        <div className={styles.progress} role="group" aria-label="Các bước hướng dẫn">
          {steps.map((item, position) => (
            <Button
              key={item.id}
              variant="ghost"
              className={styles.stepButton}
              aria-label={item.title}
              aria-current={index === position ? "step" : undefined}
              title={item.title}
              onClick={() => goTo(position)}
            >
              <span aria-hidden="true" />
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Bước trước"
            disabled={index === 0}
            onClick={() => goTo((index) => index - 1, "backward")}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
          </Button>
          <Button
            size="lg"
            aria-label={last ? undefined : "Bước tiếp theo"}
            onClick={last ? onFinish : () => goTo((index) => index + 1)}
          >
            {last ? "Hoàn tất" : "Tiếp theo"}
            <HugeiconsIcon icon={last ? Tick02Icon : ArrowRight01Icon} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  )
}
