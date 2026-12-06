"use client"

import { useState } from "react"
import { Slider } from "@base-ui/react/slider"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"

const defaultSliderMax = 5_000_000
const maxEntryPrice = 1_000_000_000
const step = 1_000
const numberFormat = new Intl.NumberFormat("vi-VN")
const thumbClass = "size-5 rounded-full border-2 border-primary bg-card has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-ink"

interface PriceRange {
  minRate: number
  maxRate: number | null
}

export function PriceRangeFilter({ minRate, maxRate, onChange }: PriceRange & {
  onChange: (range: PriceRange) => void
}) {
  const [dragValues, setDragValues] = useState<readonly number[] | null>(null)
  const sliderMax = Math.min(maxEntryPrice, Math.max(
    defaultSliderMax,
    Math.ceil(Math.max(minRate + step, maxRate ?? 0) / step) * step
  ))
  const [low, high] = dragValues ?? [minRate, maxRate ?? sliderMax]
  const shownMax = resolveMax(high)

  function resolveMax(price: number) {
    return price === sliderMax && maxRate !== sliderMax ? null : price
  }

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-3">
        <PriceLimitField
          label="Tối thiểu"
          price={low}
          onChange={(price) => onChange({ minRate: Math.min(price ?? 0, maxRate ?? maxEntryPrice), maxRate })}
        />
        <PriceLimitField
          label="Tối đa"
          price={shownMax}
          onChange={(price) => onChange({ minRate, maxRate: price === null ? null : Math.max(minRate, price) })}
        />
      </div>
      <Slider.Root
        value={[low, high]}
        max={sliderMax}
        step={step}
        largeStep={step * 10}
        thumbAlignment="edge"
        thumbCollisionBehavior="none"
        onValueChange={setDragValues}
        onValueCommitted={([lower, upper]) => {
          setDragValues(null)
          onChange({ minRate: lower, maxRate: resolveMax(upper) })
        }}
      >
        <Slider.Control className="flex min-h-11 w-full touch-none items-center select-none">
          <Slider.Track className="h-1.5 w-full rounded-full bg-control-border/40">
            <Slider.Indicator className="rounded-full bg-primary" />
            <Slider.Thumb index={0} aria-label="Giá tối thiểu" aria-valuetext={`${numberFormat.format(low)} đồng`} className={thumbClass} />
            <Slider.Thumb index={1} aria-label="Giá tối đa" aria-valuetext={shownMax === null ? "Không giới hạn" : `${numberFormat.format(shownMax)} đồng`} className={thumbClass} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </div>
  )
}

function PriceLimitField({ label, price, onChange }: {
  label: string
  price: number | null
  onChange: (price: number | null) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const display = price === null ? "" : numberFormat.format(price)

  return (
    <FormField label={label}>
      <div className="relative">
        <Input
          inputMode="numeric"
          maxLength={13}
          value={draft ?? display}
          placeholder="Không giới hạn"
          className="h-11 rounded-md pr-8 tabular-nums"
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
          onBlur={() => {
            if (draft === null) return
            const next = draft === "" ? null : Math.min(Number(draft), maxEntryPrice)
            if (next !== price) onChange(next)
            setDraft(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">₫</span>
      </div>
    </FormField>
  )
}
