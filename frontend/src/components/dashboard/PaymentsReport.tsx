import type {
  PaymentReport,
  ReportRange,
  ReportResource,
} from "@/lib/types/dashboard"
import { paymentLabels } from "@/lib/types/dashboard"
import { ReportSection } from "./ReportSection"
import { MetricGrid } from "@/src/components/shared/metric-grid"
import { ReportTimeChart } from "./ReportTimeChart"
import { PaymentObjectTable } from "./PaymentObjectTable"
import { reportMoney, reportNumber } from "./report-format"

export function PaymentsReport({
  resource,
  range,
  isOwner,
}: {
  resource: ReportResource<PaymentReport>
  range: ReportRange
  isOwner: boolean
}) {
  const data = resource.data
  const labels = [...paymentLabels]
  labels[3] = isOwner ? "Tổng đã thanh toán" : "Tổng đã nhận"
  return (
    <ReportSection
      id="payments-report"
      title="Payments / Thanh toán"
      description={
        isOwner
          ? "Các khoản đã ghi nhận thanh toán trong nhóm, theo ngày thanh toán. Không bao gồm lương phải trả, hóa đơn hoặc công nợ."
          : "Chỉ hiển thị các khoản đã ghi nhận thanh toán dành cho bạn trong nhóm, theo ngày thanh toán. Không phải bảng tính lương hoặc công nợ."
      }
      resource={resource}
      empty={!data?.recordCount}
    >
      {data && (
        <>
          <MetricGrid
            label="Thống kê thanh toán"
            items={labels.map((label, index) => ({
              label,
              value: index
                ? reportMoney(data.totals[index])
                : reportNumber(data.totals[index]),
            }))}
          />
          <ReportTimeChart
            title={isOwner ? "Tiền đã thanh toán" : "Tiền đã nhận"}
            report={data}
            range={range}
            labels={labels}
            indices={[1, 2]}
            money
          />
          <PaymentObjectTable
            key={`${range.from}:${range.until}`}
            report={data}
          />
        </>
      )}
    </ReportSection>
  )
}
