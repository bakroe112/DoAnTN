"use client"

import { useId } from "react"
import { allergySeverityLevels, type AllergySeverity } from "@/lib/types/health"
import { cn } from "@/lib/utils"

function Star({ filled }: { filled: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        filled
          ? "text-[color:color-mix(in_srgb,var(--danger-ink)_72%,var(--foreground))] dark:text-[color:color-mix(in_srgb,var(--danger-ink)_77%,var(--card))]"
          : "text-muted-foreground"
      }
    >
      {filled ? "✦" : "✧"}
    </span>
  )
}

export function AllergySeverityDisplay({ value }: { value?: AllergySeverity }) {
  return (
    <p className="text-meta flex flex-wrap items-center gap-x-2 text-muted-foreground">
      <span
        aria-hidden="true"
        className="inline-flex gap-0.5 text-base leading-none"
      >
        {allergySeverityLevels.map((level) => (
          <Star key={level} filled={value != null && level <= value} />
        ))}
      </span>
      {value != null ? (
        <span className="sr-only">Mức độ nghiêm trọng: {value}/5 sao</span>
      ) : (
        <span>Chưa đánh giá</span>
      )}
    </p>
  )
}

export function AllergySeverityPicker({
  value,
  onChange,
}: {
  value?: AllergySeverity
  onChange: (value?: AllergySeverity) => void
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium">Mức độ nghiêm trọng</legend>
      <div className="flex flex-wrap items-center gap-x-2">
        <div className="flex max-w-full flex-wrap">
          {allergySeverityLevels.map((level) => (
            <label key={level} className="relative block cursor-pointer">
              <input
                type="radio"
                name={name}
                value={level}
                checked={value === level}
                onChange={() => onChange(level)}
                className="peer sr-only"
              />
              <span className="sr-only">{level} sao</span>
              <span className="grid size-10 place-items-center rounded-lg text-2xl leading-none peer-checked:bg-danger-soft peer-focus-visible:outline-2 peer-focus-visible:outline-brand-ink peer-disabled:opacity-50 hover:bg-surface-secondary">
                <Star filled={value != null && level <= value} />
              </span>
            </label>
          ))}
        </div>
        <label className="relative block cursor-pointer">
          <input
            type="radio"
            name={name}
            value=""
            checked={value == null}
            onChange={() => onChange()}
            className="peer sr-only"
          />
          <span
            className={cn(
              "text-meta inline-flex min-h-10 items-center rounded-lg px-2 text-muted-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-brand-ink peer-disabled:opacity-50 hover:bg-surface-secondary",
              value == null
                ? "font-medium text-foreground"
                : "underline underline-offset-4"
            )}
          >
            {value == null ? "Chưa đánh giá" : "Bỏ đánh giá"}
          </span>
        </label>
      </div>
    </fieldset>
  )
}
