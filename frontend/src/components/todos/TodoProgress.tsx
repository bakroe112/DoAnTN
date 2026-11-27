"use client"

import { Progress } from "@base-ui/react/progress"
import { todoProgress } from "@/lib/todos"
import type { Todo } from "@/lib/types/todo"

export function TodoProgress({ todos, date }: { todos: Todo[]; date: string }) {
  const { total, completed, percent } = todoProgress(todos)
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-brand-soft p-4 sm:p-5">
      <Progress.Root
        value={percent}
        aria-label={`Tiến độ công việc ngày ${date}`}
        getAriaValueText={() =>
          `${completed} trên ${total} công việc hoàn thành, ${percent}%`
        }
        className="relative grid size-20 shrink-0 place-items-center"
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
            className="stroke-card"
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
      <div className="min-w-0 flex-1 basis-44 space-y-1">
        <h2 className="font-semibold">Tiến độ trong ngày</h2>
        <p className="text-body font-medium tabular-nums" aria-live="polite">
          {total
            ? `${completed} / ${total} công việc đã hoàn thành`
            : "Chưa có công việc trong ngày này"}
        </p>
        <p className="text-meta text-muted-foreground tabular-nums">
          Chỉ tính công việc được lên lịch ngày{" "}
          {date.split("-").reverse().join("/")}
        </p>
      </div>
    </section>
  )
}
