import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { ReactNode } from "react"
import { BILLING_PAGE_SIZE, formatMoney } from "@/lib/billing"
import type { CaregiverPayment } from "@/lib/types/billing"
import { Card } from "@/src/components/ui/card"
import { EmptyState } from "@/src/components/ui/resource-state"
import { PaymentCareDetails } from "./PaymentCareDetails"
import { PaymentReceiptCell } from "./PaymentReceiptCell"

export function BillingHistory({
  rows,
  count,
  page,
  disabled,
  onPage,
  canManage = false,
  accessError,
  onReceiptChanged = () => {},
}: {
  rows: CaregiverPayment[]
  count: number
  page: number
  disabled: boolean
  onPage: (page: number) => void
  canManage?: boolean
  accessError?: ReactNode
  onReceiptChanged?: () => void
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-5">
        <h2 className="font-semibold">Lịch sử thanh toán</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {count} khoản thanh toán · Đơn vị: VND
        </p>
      </div>
      {!rows.length ? (
        <EmptyState
          className="p-8 text-center"
          description="Chưa có khoản thanh toán phù hợp với bộ lọc."
        />
      ) : (
        <div
          className="overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Bảng lịch sử thanh toán"
        >
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="sr-only">
              Lịch sử thanh toán caregiver, tiền chăm sóc, khoản thêm và tổng
              tiền.
            </caption>
            <thead className="bg-surface-secondary text-muted-foreground">
              <tr>
                {[
                  "Caregiver",
                  "Ngày thanh toán",
                  "Care delivery",
                  "Extra",
                  "Total",
                  "Biên lai",
                ].map((label, index) => (
                  <th
                    key={label}
                    scope="col"
                    className={`px-5 py-3 font-medium ${index > 1 ? "text-right" : ""}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((payment) => (
                <tr
                  key={payment.id}
                  className="align-top hover:bg-surface-secondary/60"
                >
                  <th scope="row" className="max-w-64 px-5 py-4 font-medium">
                    <span className="break-words">
                      {payment.caregiver_name}
                    </span>
                    {payment.notes && (
                      <p className="mt-1 text-xs font-normal break-words whitespace-pre-wrap text-muted-foreground">
                        {payment.notes}
                      </p>
                    )}
                  </th>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <time dateTime={payment.paid_on}>
                      {payment.paid_on.split("-").reverse().join("/")}
                    </time>
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    <PaymentCareDetails payment={payment} />
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap tabular-nums">
                    {formatMoney(payment.extra)}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold whitespace-nowrap text-brand-ink tabular-nums">
                    {formatMoney(payment.total)}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <PaymentReceiptCell
                      payment={payment}
                      canManage={canManage}
                      disabled={disabled}
                      accessError={accessError}
                      onChanged={onReceiptChanged}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {count > BILLING_PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            Trang {page + 1}/{Math.ceil(count / BILLING_PAGE_SIZE)}
          </span>
          <div className="flex gap-2">
            <IconButton
              variant="outline"
              size="icon-sm"
              disabled={disabled || page === 0}
              onClick={() => onPage(page - 1)}
              icon={ArrowLeft01Icon}
              label="Trang trước"
            />
            <IconButton
              variant="outline"
              size="icon-sm"
              disabled={disabled || (page + 1) * BILLING_PAGE_SIZE >= count}
              onClick={() => onPage(page + 1)}
              icon={ArrowRight01Icon}
              label="Trang sau"
            />
          </div>
        </div>
      )}
    </Card>
  )
}
