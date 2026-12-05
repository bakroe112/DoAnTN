import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Clock01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconButton } from "@/src/components/ui/icon-button"
import type { ReactNode } from "react"
import { BILLING_PAGE_SIZE, formatMoney } from "@/lib/billing"
import type { CaregiverPayment } from "@/lib/types/billing"
import { cn } from "@/lib/utils"
import { Card } from "@/src/components/ui/card"
import { EmptyState } from "@/src/components/ui/resource-state"
import { PaymentCareDetails } from "./PaymentCareDetails"
import { PaymentReceiptCell } from "./PaymentReceiptCell"
import styles from "./billing-workspace.module.css"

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
    <Card className={styles.panel}>
      <div className={cn("flex-wrap justify-between", styles.panelTitle)}>
        <h2 className="flex items-center gap-2">
          <HugeiconsIcon icon={Clock01Icon} aria-hidden="true" />
          Lịch sử thanh toán
        </h2>
        <p className="text-meta font-medium text-muted-foreground tabular-nums">
          {count} khoản thanh toán · Đơn vị: VND
        </p>
      </div>
      {!rows.length ? (
        <div className={styles.panelBody}>
          <EmptyState description="Chưa có khoản thanh toán phù hợp với bộ lọc." />
        </div>
      ) : (
        <div
          className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          tabIndex={0}
          role="region"
          aria-label="Bảng lịch sử thanh toán"
        >
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="sr-only">
              Lịch sử thanh toán cho người chăm sóc, gồm tiền chăm sóc, khoản
              thêm và tổng tiền.
            </caption>
            <thead className="bg-surface-secondary text-muted-foreground">
              <tr>
                {[
                  "Người chăm sóc",
                  "Ngày thanh toán",
                  "Tiền chăm sóc",
                  "Khoản thêm",
                  "Tổng tiền",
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
