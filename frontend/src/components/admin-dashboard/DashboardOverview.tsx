import Link from "next/link"
import {
  Alert02Icon,
  ArrowRight01Icon,
  Task01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { ADMIN_PAGES } from "@/lib/auth/application-access"
import { displayTime } from "@/lib/community/constants"
import type { AdminDashboardSnapshot } from "@/lib/services/admin-dashboard"
import { cn } from "@/lib/utils"
import { IconTile } from "@/src/components/shared/icon-tile"
import { ButtonLink } from "@/src/components/ui/button-link"
import { Card } from "@/src/components/ui/card"
import { EmptyState } from "@/src/components/ui/resource-state"
import { reportNumber } from "../dashboard/report-format"

export function DashboardQueues({ data }: { data: AdminDashboardSnapshot }) {
  const queues = [
    {
      label: "Báo cáo chờ xử lý",
      count: data.pending_reports,
      href: ADMIN_PAGES.reports,
      icon: Alert02Icon,
    },
    {
      label: "Nội dung chờ duyệt",
      count: data.pending_entries,
      href: `${ADMIN_PAGES.content}?status=pending`,
      icon: Task01Icon,
    },
  ]

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <section aria-labelledby="admin-queues" className="space-y-3">
        <h2 id="admin-queues" className="text-lg font-semibold">
          Cần xử lý
        </h2>
        <ul className="grid gap-2 @2xl:grid-cols-2">
          {queues.map(({ label, count, href, icon }) => (
            <li key={label} className="min-w-0">
              <Link
                href={href}
                className={cn(
                  "flex h-full min-h-14 items-center gap-3 rounded-xl border border-border p-3 hover:border-primary",
                  count > 0 ? "bg-warning-soft" : "bg-surface-secondary"
                )}
              >
                <IconTile
                  icon={icon}
                  tone={count > 0 ? "warning" : "neutral"}
                  className="size-8 [&>svg]:size-4"
                />
                <span className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere">
                  {label}
                </span>
                <span className="text-xl font-semibold tabular-nums">
                  {reportNumber(count)}
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  aria-hidden="true"
                  className="hidden size-4 shrink-0 sm:block"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="admin-oldest-reports" className="space-y-2">
        <h3 id="admin-oldest-reports" className="text-sm font-semibold">
          Báo cáo chờ lâu nhất
        </h3>
        {data.oldest_reports.length ? (
          <ul className="divide-y divide-border">
            {data.oldest_reports.map((report) => (
              <li key={report.id}>
                <Link
                  href={`${ADMIN_PAGES.reports}?report=${report.id}${report.target_kind === "account" || report.target_kind === "review" ? "&feedback=1" : ""}`}
                  className="group flex min-h-12 items-center gap-3 rounded-lg p-2 hover:bg-surface-secondary"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium wrap-anywhere group-hover:text-brand-ink">
                      {{ comment: "Bình luận bị báo cáo", entry: "Bài đăng bị báo cáo",
                        account: "Tài khoản bị báo cáo", review: "Đánh giá bị báo cáo" }[report.target_kind]}
                    </p>
                    <p className="text-meta wrap-anywhere text-muted-foreground">
                      {report.reason}
                    </p>
                    <time
                      dateTime={report.created_at}
                      className="text-meta text-muted-foreground tabular-nums"
                    >
                      {displayTime(report.created_at)}
                    </time>
                  </div>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    aria-hidden="true"
                    className="size-4 shrink-0 text-brand-ink"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState description="Không có báo cáo vi phạm chờ xử lý." />
        )}
      </section>
    </Card>
  )
}

export function DashboardAccounts({
  accounts,
}: {
  accounts: AdminDashboardSnapshot["accounts"]
}) {
  const groups = [
    { label: "Người nhà", count: accounts.owner },
    { label: "Người chăm sóc", count: accounts.caregiver },
    { label: "Quản trị viên", count: accounts.admin },
  ]

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <section aria-labelledby="admin-accounts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="admin-accounts" className="text-lg font-semibold">
            Tài khoản hệ thống
          </h2>
          <ButtonLink
            href={ADMIN_PAGES.accounts}
            variant="outline"
            className="min-h-10"
          >
            Quản lý tài khoản
          </ButtonLink>
        </div>
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-surface-secondary p-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-meta wrap-anywhere text-muted-foreground">
              Tổng tài khoản
            </dt>
            <dd className="text-2xl font-semibold wrap-anywhere tabular-nums">
              {reportNumber(accounts.total)}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-meta wrap-anywhere text-muted-foreground">
              Đang bị khóa
            </dt>
            <dd className="text-2xl font-semibold wrap-anywhere tabular-nums">
              {reportNumber(accounts.locked)}
            </dd>
          </div>
        </dl>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Phân bố tài khoản</h3>
          {accounts.total > 0 ? (
            <ul className="space-y-3">
              {groups.map(({ label, count }) => (
                <li
                  key={label}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
                >
                  <span className="text-sm wrap-anywhere">{label}</span>
                  <span className="text-sm font-semibold tabular-nums">
                    {reportNumber(count)}
                  </span>
                  <div
                    aria-hidden="true"
                    className="col-span-full h-1.5 overflow-hidden rounded-full bg-surface-secondary"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(count / accounts.total) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState description="Chưa có tài khoản để phân nhóm." />
          )}
        </div>
      </section>
    </Card>
  )
}
