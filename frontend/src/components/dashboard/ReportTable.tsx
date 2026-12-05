"use client"

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import type { ReactNode } from "react"
import { Card } from "@/src/components/ui/card"
import styles from "./dashboard.module.css"

export interface ReportTableRow {
  key: string
  label: string
  values: ReactNode[]
}
export function ReportTable({
  caption,
  firstColumn,
  columns,
  rows,
  totals,
  totalsLabel = "Tổng toàn bộ",
}: {
  caption: string
  firstColumn: string
  columns: string[]
  rows: ReportTableRow[]
  totals?: ReactNode[]
  totalsLabel?: string
}) {
  const [requestedPage, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(rows.length / 10))
  const page = Math.min(requestedPage, pages - 1)
  return (
    <Card className={styles.card}>
      <h3 className={styles.cardTitle}>{caption}</h3>
      <div
        className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table className="w-full text-sm tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 text-left whitespace-nowrap">
                {firstColumn}
              </th>
              {columns.map((column) => (
                <th
                  scope="col"
                  key={column}
                  className="px-5 py-3 text-right whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * 10, page * 10 + 10).map((row) => (
              <tr
                key={row.key}
                className="border-b border-border/60 last:border-0"
              >
                <th
                  scope="row"
                  className="max-w-72 min-w-40 px-5 py-3 text-left font-normal break-words whitespace-normal"
                >
                  {row.label}
                </th>
                {row.values.map((value, index) => (
                  <td
                    key={index}
                    className="max-w-80 px-5 py-3 text-right break-words whitespace-normal"
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  Không có kết quả phù hợp.
                </td>
              </tr>
            )}
          </tbody>
          {totals && (
            <tfoot className="border-t bg-muted/40 font-semibold">
              <tr>
                <th
                  scope="row"
                  className="px-5 py-3 text-left whitespace-nowrap"
                >
                  {totalsLabel}
                </th>
                {totals.map((value, index) => (
                  <td
                    key={index}
                    className="px-5 py-3 text-right whitespace-nowrap"
                  >
                    {value}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {pages > 1 && (
        <nav
          aria-label={`Phân trang ${caption}`}
          className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
        >
          <span className="text-xs text-muted-foreground">
            Trang {page + 1} / {pages} · {rows.length} dòng
          </span>
          <div className="flex gap-2">
            <IconButton
              size="icon-sm"
              variant="outline"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              icon={ArrowLeft01Icon}
              label="Trang trước"
            />
            <IconButton
              size="icon-sm"
              variant="outline"
              disabled={page + 1 === pages}
              onClick={() => setPage(page + 1)}
              icon={ArrowRight01Icon}
              label="Trang sau"
            />
          </div>
        </nav>
      )}
    </Card>
  )
}
