"use client"

import { Progress } from "@base-ui/react/progress"
import { TaskDone01Icon } from "@hugeicons/core-free-icons"
import { todoProgress } from "@/lib/todos"
import type { Todo } from "@/lib/types/todo"
import { ProfilePanel } from "@/src/components/elderly/ProfilePanel"

export function TodoProgress({ todos, date }: { todos: Todo[]; date: string }) {
  const { total, completed, percent } = todoProgress(todos)
  return (
    <ProfilePanel
      title="Tiến độ trong ngày"
      icon={TaskDone01Icon}
      heading="h2"
      bodyClassName="flex flex-wrap items-center gap-3"
    >
      <Progress.Root
        value={percent}
        aria-label={`Tiến độ công việc ngày ${date}`}
        getAriaValueText={() =>
          `${completed} trên ${total} công việc hoàn thành, ${percent}%`
        }
        className="relative grid size-16 shrink-0 place-items-center"
      >
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 size-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            strokeWidth="9"
            className="stroke-brand-soft"
          />
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            strokeWidth="9"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
            strokeLinecap="round"
            className="stroke-brand-ink transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none"
          />
        </svg>
        <Progress.Value className="text-lg font-semibold text-brand-ink tabular-nums" />
      </Progress.Root>
      <div className="min-w-0 flex-1 basis-32 space-y-1">
        <p className="text-body font-medium tabular-nums" aria-live="polite">
          {total
            ? `${completed} / ${total} công việc đã hoàn thành`
            : "Chưa có công việc trong ngày này"}
        </p>
        <p className="text-meta text-muted-foreground tabular-nums">
          Ngày {date.split("-").reverse().join("/")}
        </p>
      </div>
    </ProfilePanel>
  )
}
