import type { ReactNode } from "react"
import type { ReportResource } from "@/lib/types/dashboard"
import { Card } from "@/src/components/ui/card"
import {
  LoadError,
  PageLoading,
  EmptyState,
} from "@/src/components/ui/resource-state"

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
  const Container = nested ? "div" : "section"
  const Heading = nested ? "h3" : "h2"
  return (
    <Container aria-labelledby={id} className="min-w-0 space-y-4">
      <div className="space-y-1 border-b pb-3">
        <Heading
          id={id}
          className={nested ? "font-semibold" : "text-xl font-semibold"}
        >
          {title}
        </Heading>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {resource.loading ? (
        <PageLoading />
      ) : error ? (
        <LoadError message={error} retry={resource.refresh} />
      ) : empty ? (
        <Card className="p-6">
          <EmptyState description="Chưa có dữ liệu phù hợp để thống kê." />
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
    </Container>
  )
}
