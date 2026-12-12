import type { ReactNode } from "react"
import { PageHeader } from "@/src/components/ui/page-header"

export function ConversationHeader({
  title,
  metadata,
  leading,
}: {
  title: string
  metadata?: string
  leading: ReactNode
}) {
  return (
    <PageHeader
      as="h2"
      title={title}
      metadata={metadata}
      leading={leading}
      className="card-background rounded-card border bg-card p-3 sm:p-4"
    />
  )
}
