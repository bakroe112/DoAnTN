"use client"

import { useState } from "react"
import type { TaskGroup } from "@/lib/types/dashboard-detail"
import { todoPriorities, todoStatusLabels } from "@/lib/types/todo"
import { formatReportDate } from "@/lib/dashboard/dates"
import { Input } from "@/src/components/ui/input"
import { ReportTable } from "./ReportTable"

export function TaskGroupDetails({ group }: { group: TaskGroup }) {
  const [query, setQuery] = useState("")
  const tasks = group.tasks.filter((task) =>
    (task.title ?? "")
      .toLocaleLowerCase("vi")
      .includes(query.trim().toLocaleLowerCase("vi"))
  )
  return (
    <div className="space-y-3">
      <Input
        type="search"
        aria-label="Tìm tên công việc"
        placeholder="Tìm tên công việc..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ReportTable
        key={query}
        caption="Chi tiết công việc"
        firstColumn="Công việc"
        columns={["Ngày lên lịch", "Giờ hạn", "Ưu tiên", "Trạng thái"]}
        rows={tasks.map((task) => ({
          key: task.id,
          label: task.title || "Công việc chưa có tên",
          values: [
            formatReportDate(task.scheduled_date),
            task.due_time?.slice(0, 5) || "Cuối ngày",
            todoPriorities[task.priority ?? "normal"],
            task.completed_late ? todoStatusLabels.late : group.name,
          ],
        }))}
      />
    </div>
  )
}
