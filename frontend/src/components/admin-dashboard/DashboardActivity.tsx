import { ADMIN_PAGES } from "@/lib/auth/application-access"
import type { AdminDashboardSnapshot } from "@/lib/services/admin-dashboard"
import { Disclosure } from "@/src/components/shared/disclosure"
import { ButtonLink } from "@/src/components/ui/button-link"
import { Card } from "@/src/components/ui/card"
import { EmptyState } from "@/src/components/ui/resource-state"
import { ReportChart } from "../dashboard/ReportChart"
import { reportNumber } from "../dashboard/report-format"

const shortDate = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
})
const longDate = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeZone: "UTC",
})

function formatDay(day: string, format = longDate) {
  return format.format(new Date(day + "T00:00:00Z"))
}

export function DashboardActivity({
  registrations,
  support,
}: {
  registrations: AdminDashboardSnapshot["registrations"]
  support: number
}) {
  const total = registrations.reduce((sum, day) => sum + day.count, 0)
  const range = `${formatDay(registrations[0].day)} đến ${formatDay(registrations[registrations.length - 1].day)}`

  return (
    <>
      <p className="text-meta text-muted-foreground tabular-nums">
        {range} · Bao gồm hôm nay
      </p>
      <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {total ? (
          <ReportChart
            title={`Tài khoản mới (${reportNumber(total)})`}
            kind="bar"
            hideLegend
            labels={registrations.map(({ day }) => formatDay(day, shortDate))}
            ranges={registrations.map(({ day }) => formatDay(day))}
            series={[
              {
                label: "Tài khoản mới",
                values: registrations.map(({ count }) => count),
              },
            ]}
          >
            <Disclosure
              label="Xem số tài khoản mới theo ngày"
              className="border-t border-border"
            >
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Số tài khoản mới từng ngày theo giờ Việt Nam
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="p-2 text-left">
                      Ngày
                    </th>
                    <th scope="col" className="p-2 text-right">
                      Tài khoản mới
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {registrations.map(({ day, count }) => (
                    <tr key={day}>
                      <th scope="row" className="p-2 text-left font-normal">
                        <time dateTime={day}>{formatDay(day)}</time>
                      </th>
                      <td className="p-2 text-right">{reportNumber(count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Disclosure>
          </ReportChart>
        ) : (
          <Card className="space-y-3 p-4 sm:p-5">
            <h3 className="font-semibold">Tài khoản mới (0)</h3>
            <EmptyState description="Không có tài khoản mới trong khoảng thời gian này." />
          </Card>
        )}

        <Card className="space-y-3 p-4 sm:p-5">
          <h3 className="font-semibold">Yêu cầu hỗ trợ đã nhận</h3>
          <p className="text-2xl font-semibold tabular-nums">
            {reportNumber(support)}
          </p>
          {support === 0 && (
            <p className="text-meta text-muted-foreground">
              Không có yêu cầu trong kỳ.
            </p>
          )}
          <ButtonLink
            href={ADMIN_PAGES.support}
            variant="outline"
            className="min-h-10"
          >
            Mở hộp thư hỗ trợ
          </ButtonLink>
        </Card>
      </div>
    </>
  )
}
