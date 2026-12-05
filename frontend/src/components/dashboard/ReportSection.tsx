import type { ReactNode } from "react"
import type { ReportResource } from "@/lib/types/dashboard"
import { Card } from "@/src/components/ui/card"
import {
  LoadError,
  PageLoading,
  EmptyState,
} from "@/src/components/ui/resource-state"
import styles from "./dashboard.module.css"

export function ReportHeading({
  id,
  title,
  description,
  nested,
}: {
  id: string
  title: string
  description?: string
  nested?: boolean
}) {
  const Heading = nested ? "h3" : "h2"
  return (
    <div className="space-y-1 border-b border-border pb-3">
      <Heading
        id={id}
        className={
          nested ? "font-semibold" : "text-xl font-semibold text-brand-ink"
        }
      >
        {title}
      </Heading>
      {description && (
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  )
}

export function ReportSection<T>({
  id,
  title,
  description,
  resource,
  empty,
  children,
  nested = false,
}: {
  id: string
  title: string
  description?: string
  resource: ReportResource<T>
  empty: boolean
  children: ReactNode
  nested?: boolean
}) {
  const error = resource.error || resource.refreshError
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-4">
      <ReportHeading
        id={id}
        title={title}
        description={description}
        nested={nested}
      />
      {resource.loading ? (
        <PageLoading />
      ) : error ? (
        <LoadError message={error} retry={resource.refresh} />
      ) : empty ? (
        <Card className={styles.card}>
          <div className={styles.cardBody}>
            <EmptyState description="Chưa có dữ liệu phù hợp để thống kê." />
          </div>
        </Card>
      ) : (
        <>
          {resource.refreshing && (
            <p role="status" className="text-xs text-muted-foreground">
              Đang cập nhật báo cáo...
            </p>
          )}
          {children}
        </>
      )}
    </section>
  )
}
