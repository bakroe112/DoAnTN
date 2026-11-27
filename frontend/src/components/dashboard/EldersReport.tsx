import type { ElderlyReport, ReportResource } from "@/lib/types/dashboard"
import { ReportSection } from "./ReportSection"
import { MetricGrid } from "@/src/components/shared/metric-grid"
import { ReportObjectTable } from "./ReportObjectTable"
import { ElderHealthDetails } from "./ElderHealthDetails"
import { reportNumber } from "./report-format"
import type { ElderHealthSummary } from "@/lib/types/dashboard-detail"

function healthTotals(items: ElderHealthSummary[]) {
  const knownSum = (key: "allergyCount" | "conditionCount") =>
    items.some((item) => item[key] === null)
      ? "-"
      : reportNumber(items.reduce((sum, item) => sum + item[key]!, 0))
  return [
    knownSum("allergyCount"),
    knownSum("conditionCount"),
    ...(["activeDrugs", "takenDrugs", "takenCount"] as const).map((key) =>
      reportNumber(items.reduce((sum, item) => sum + item[key], 0))
    ),
  ]
}

export function EldersReport({
  resource,
}: {
  resource: ReportResource<ElderlyReport>
}) {
  const data = resource.data
  const count = (value: number | null) =>
    value === null ? "-" : reportNumber(value)
  return (
    <ReportSection
      id="elders-report"
      title="Elders / Người cao tuổi"
      resource={resource}
      empty={!data?.total}    >
      {data && (
        <>
          <MetricGrid
            label="Thống kê sức khỏe người cao tuổi"
            items={[
              {
                label: "Người có dị ứng",
                value: reportNumber(data.withAllergies),
              },
              {
                label: "Người có bệnh lý",
                value: reportNumber(data.withConditions),
              },
              {
                label: "Người đang dùng thuốc",
                value: reportNumber(data.withActiveDrugs),
              },
            ]}
          />
          <ReportObjectTable
            caption="Thống kê sức khỏe theo người cao tuổi"
            firstColumn="Người cao tuổi"
            columns={[
              "Số dị ứng",
              "Số bệnh lý",
              "Số loại thuốc đang dùng",
              "Số loại thuốc đã từng uống",
              "Số lần đã uống",
            ]}
            items={data.people}
            values={(person) => [
              count(person.allergyCount),
              count(person.conditionCount),
              reportNumber(person.activeDrugs),
              reportNumber(person.takenDrugs),
              reportNumber(person.takenCount),
            ]}
            totals={healthTotals}
            description="Sức khỏe hiện tại và lịch sử uống thuốc toàn bộ. Số lần uống chỉ tính các lượt Taken."
            detail={(person) => <ElderHealthDetails person={person} />}
          />
        </>
      )}
    </ReportSection>
  )
}
