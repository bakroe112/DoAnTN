import { Alert02Icon, StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { RatingSummary } from "@/lib/types/care-feedback"

const scoreFormat = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function CareRatingBadge({ summary }: { summary: RatingSummary }) {
  if (!summary.count || summary.average === null)
    return <span className="text-sm text-muted-foreground">Chưa có đánh giá</span>
  const high = summary.count >= 3 && summary.average >= 4.5
  const low = summary.count >= 3 && summary.average < 3
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
        <HugeiconsIcon icon={StarIcon} className="size-4 text-brand-ink" aria-hidden />
        {scoreFormat.format(summary.average)}/5
      </span>
      <span className="text-muted-foreground">({summary.count} lượt)</span>
      {(high || low) && (
        <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold "
          + (high ? "bg-success-soft text-success-ink" : "bg-warning-soft text-warning-ink")}>
          <HugeiconsIcon icon={high ? StarIcon : Alert02Icon} className="size-4" aria-hidden />
          {high ? "Được đánh giá cao" : "Phản hồi chưa tốt"}
        </span>
      )}
    </div>
  )
}
