"use client"

import { Alert02Icon, Flag02Icon, LockIcon, Shield01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useResource } from "@/lib/hooks/use-resource"
import { displayTime } from "@/lib/community/constants"
import { loadAdminDiscipline, loadOwnDiscipline } from "@/lib/services/community/care-feedback"
import type { DisciplineLevel } from "@/lib/types/care-feedback"
import { Disclosure } from "@/src/components/shared/disclosure"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { AdminCareIncidents } from "./AdminCareIncidents"

const stages = {
  1: { label: "Bị nhắc nhở", icon: Flag02Icon, style: "bg-info-soft text-info-ink" },
  2: { label: "Bị cảnh cáo", icon: Alert02Icon, style: "bg-warning-soft text-warning-ink" },
  3: { label: "Sát ngưỡng khóa", icon: Shield01Icon, style: "bg-danger-soft text-danger-ink" },
  4: { label: "Khóa vĩnh viễn", icon: LockIcon, style: "bg-danger-soft text-danger-ink" },
}
const severities = { notice: "Nhắc nhở", warning: "Cảnh cáo", serious: "Nghiêm trọng" }

export function DisciplineBadge({ level }: { level: DisciplineLevel }) {
  const stage = stages[level]
  return <span className={"inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold " + stage.style}>
    <HugeiconsIcon icon={stage.icon} aria-hidden className="size-4" />
    Lv. {level} · {stage.label}
  </span>
}

export function CareDiscipline({ userId, admin = false }: { userId: string; admin?: boolean }) {
  const resource = useResource(userId, admin ? loadAdminDiscipline : loadOwnDiscipline, "Không thể tải lịch sử kỷ luật.")
  if (resource.loading) return <LoadingState />
  if (resource.error) return <LoadError message={resource.error} retry={resource.refresh} />
  const marks = resource.data?.marks ?? []
  const latest = marks.at(-1)
  if (!latest) return admin
    ? <AdminCareIncidents userId={userId} marks={0} onChanged={resource.refresh} />
    : null
  return (
    <section aria-label="Cấp kỷ luật" className="space-y-3 rounded-card border bg-card p-4">
      <h2 className="font-semibold">Cấp kỷ luật</h2>
      <DisciplineBadge level={latest.level} />
      <ol aria-label={"Tiến trình kỷ luật, cấp " + latest.level + " trên 4"} className="grid grid-cols-4 gap-2">
        {([1, 2, 3, 4] as const).map((level) => <li key={level}
          aria-current={latest.level === level ? "step" : undefined}
          className={"flex min-w-0 flex-col items-center gap-1 rounded-lg p-1.5 text-xs "
            + (level <= latest.level ? stages[level].style : "bg-surface-secondary text-supporting-ink")}>
          <HugeiconsIcon icon={stages[level].icon} aria-hidden className="size-4" />
          <span className="whitespace-nowrap">Lv. {level}</span>
          <span className="sr-only">{stages[level].label}</span>
        </li>)}
      </ol>
      <Disclosure label="Lịch sử đánh dấu">
        <ol className="space-y-2">
          {marks.map((mark) => <li key={mark.level} className="space-y-1 rounded-lg bg-surface-secondary p-3 text-sm">
            <p className="font-medium">Lv. {mark.level} · {severities[mark.severity]} · {displayTime(mark.created_at)}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{mark.note}</p>
          </li>)}
        </ol>
      </Disclosure>
      {admin && <AdminCareIncidents userId={userId} marks={latest.level} onChanged={resource.refresh} />}
    </section>
  )
}
