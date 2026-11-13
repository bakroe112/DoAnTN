import type {
  OverdueReport,
  ReportRange,
  ReportResource,
  TodoReport,
} from "@/lib/types/dashboard"
import { taskLabels } from "@/lib/types/dashboard"
import { LoadError, PageLoading } from "@/src/components/ui/resource-state"
import { ReportSection } from "./ReportSection"
import { ReportCounters } from "./ReportCounters"
import { ReportChart } from "./ReportChart"
import { TaskObjectTable } from "./TaskObjectTable"
import { reportNumber } from "./report-format"

export function TasksReport({
  resource,
  overdue,
  range,
}: {
  resource: ReportResource<TodoReport>
  overdue: ReportResource<OverdueReport>
  range: ReportRange
}) {
  const data = resource.data
  const error = overdue.error || overdue.refreshError
  return (
    <section aria-labelledby="tasks-report" className="min-w-0 space-y-4">
      <div className="space-y-1 border-b pb-3">
        <h2 id="tasks-report" className="text-xl font-semibold">
          My Tasks / Công việc của tôi
        </h2>
        <p className="text-sm text-muted-foreground">
          Công việc cá nhân của tài khoản đăng nhập, không phụ thuộc nhóm đang
          chọn. Trạng thái phản ánh hiện tại.
        </p>
      </div>
      {overdue.loading ? (
        <PageLoading />
      ) : error ? (
        <LoadError message={error} retry={overdue.refresh} />
      ) : (
        overdue.data && (
          <ReportCounters
            label="Công việc quá hạn toàn bộ"
            items={[
              {
                label: "Tổng công việc quá hạn chưa hoàn thành",
                value: reportNumber(overdue.data.overdueAllTime),
                hint: "Toàn bộ thời gian, không phụ thuộc bộ lọc ngày",
              },
            ]}
          />
        )
      )}
      <ReportSection
        nested
        id="tasks-period-report"
        title="Trong khoảng ngày đã chọn"
        description="Lọc theo ngày lên lịch. Quá hạn trong khoảng là một phần của công việc chưa hoàn thành."
        resource={resource}
        empty={!data?.recordCount}
      >
        {data && (
          <>
            <ReportCounters
              label="Công việc trong khoảng ngày"
              items={taskLabels.map((label, index) => ({
                label,
                value: reportNumber(data.totals[index]),
              }))}
            />
            <ReportChart
              title="Trạng thái công việc trong khoảng ngày"
              kind="doughnut"
              labels={[
                "Đã hoàn thành",
                "Chưa hoàn thành, chưa quá hạn",
                "Quá hạn",
              ]}
              series={[
                {
                  label: "Công việc",
                  values: [
                    data.totals[1],
                    data.totals[2] - data.totals[3],
                    data.totals[3],
                  ],
                },
              ]}
            />
            <TaskObjectTable
              key={`${range.from}:${range.until}`}
              report={data}
            />
          </>
        )}
      </ReportSection>
    </section>
  )
}
