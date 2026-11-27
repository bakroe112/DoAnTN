import type {
  MedicationReport as Report,
  ReportRange,
  ReportResource,
} from "@/lib/types/dashboard"
import { medicationLabels } from "@/lib/types/dashboard"
import { ReportSection } from "./ReportSection"
import { MetricGrid } from "@/src/components/shared/metric-grid"
import { ReportTimeChart } from "./ReportTimeChart"
import { MedicationObjectTable } from "./MedicationObjectTable"
import { reportNumber } from "./report-format"

export function MedicationReport({
  resource,
  range,
}: {
  resource: ReportResource<Report>
  range: ReportRange
}) {
  const data = resource.data
  return (
    <ReportSection
      id="medication-report"
      title="Medication / Dùng thuốc"
      resource={resource}
      empty={!data?.recordCount}
    >
      {data && (
        <>
          <MetricGrid
            label="Thống kê lịch sử dùng thuốc"
            items={[4, 0, 1, 2, 3].map((index) => ({
              label: medicationLabels[index],
              value: reportNumber(data.totals[index]),
            }))}
          />
          <ReportTimeChart
            title="Lượt ghi nhận dùng thuốc"
            report={data}
            range={range}
            labels={medicationLabels}
            indices={[0, 1, 2, 3]}
          />
          <MedicationObjectTable
            key={`${range.from}:${range.until}`}
            report={data}
          />
        </>
      )}
    </ReportSection>
  )
}
