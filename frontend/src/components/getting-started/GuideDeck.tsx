import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/src/components/ui/button"
import type { GuideStep } from "./steps"
import styles from "./guide.module.css"

export type GuidePosition = {
  index: number
  previousIndex: number | null
  direction: "forward" | "backward"
}

function previewPositions(index: number, count: number) {
  const start = Math.min(index, count - 3)
  return [start, start + 1, start + 2].filter((position) => position !== index)
}

function GuideScene({ step }: { step: GuideStep }) {
  const [screen, action, result] = step.scene

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.halo} />
      <div className={styles.mockWindow}>
        <span className={styles.screen}>{screen}</span>
        <div className={styles.mockContent}>
          <span className={styles.sceneIcon}><HugeiconsIcon icon={step.icon} /></span>
          <span>{action}</span>
        </div>
        <span className={styles.result}>
          <HugeiconsIcon icon={ArrowRight01Icon} />
          {result}
        </span>
      </div>
    </div>
  )
}

function PreviewContent({ step }: { step: GuideStep }) {
  return (
    <>
      <HugeiconsIcon icon={step.icon} aria-hidden="true" className="size-7" />
      <span>{step.title}</span>
    </>
  )
}

export function GuideDeck({
  steps,
  position,
  onSelect,
}: {
  steps: readonly GuideStep[]
  position: GuidePosition
  onSelect: (index: number) => void
}) {
  const { index, previousIndex, direction } = position
  const step = steps[index]
  const incomingSlot = previousIndex === null
    ? -1
    : previewPositions(previousIndex, steps.length).indexOf(index)

  return (
    <div className={styles.deck}>
      <div className={styles.activeCard}>
        {previousIndex !== null && (
          <div
            key={`outgoing-${previousIndex}`}
            className={`${styles.cardSurface} ${styles.outgoingCard}`}
            aria-hidden="true"
          >
            <GuideScene step={steps[previousIndex]} />
          </div>
        )}
        <div
          key={step.id}
          className={`${styles.cardSurface} ${previousIndex !== null ? styles.incomingCard : ""}`}
          data-preview-slot={incomingSlot}
        >
          <GuideScene step={step} />
          {direction === "forward" && incomingSlot !== -1 && (
            <div className={`${styles.previewCard} ${styles.previewOverlay}`} aria-hidden="true">
              <PreviewContent step={step} />
            </div>
          )}
        </div>
      </div>
      {previewPositions(index, steps.length).map((preview, slot) => (
        <Button
          key={slot}
          variant="outline"
          className={`${styles.preview} ${styles.previewCard}`}
          aria-label={`Xem bước ${preview + 1} · ${steps[preview].title}`}
          onClick={() => onSelect(preview)}
        >
          <PreviewContent step={steps[preview]} />
        </Button>
      ))}
    </div>
  )
}
